// Makes the checklist for the religious reviewer: a Word document with every
// content text still marked draft, and the questions in
// docs/reviewer_questions.md. It is made from the content files, so it shows
// exactly what the app shows. Texts already reviewed are shown as such, with
// nothing to tick.
//
// Run it with `npm run build:review`; it writes review-checklist.docx.
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const PICTURES = path.join(ROOT, "docs", "review");
const FONT = path.join(
  ROOT,
  "node_modules/@expo-google-fonts/amiri-quran/400Regular/AmiriQuran_400Regular.ttf",
);

const readJson = (file) =>
  JSON.parse(fs.readFileSync(path.join(ROOT, "src/content", file), "utf8"));

/** What the checklist is made from, for one school of law. */
function readContent(school = "hanafi") {
  const { parts, prayers } = readJson(`prayers/${school}.json`);
  return {
    lines: readJson("lines.json"),
    // Put together from their parts, as the app does (prayer-steps.ts).
    prayers: prayers.map((prayer) => ({
      ...prayer,
      steps: prayer.parts.flatMap(({ part, rakah }) =>
        parts
          .find(({ id }) => id === part)
          .steps.map((step) => ({ ...step, rakah })),
      ),
    })),
    guides: readJson(`guides/${school}.json`).guides,
    questions: fs.readFileSync(
      path.join(ROOT, "docs", "reviewer_questions.md"),
      "utf8",
    ),
  };
}

/**
 * Splits the questions file into its `##` sections, each a list of blocks: a
 * heading, a paragraph, a question or a table.
 */
function parseQuestions(markdown) {
  const sections = [];
  const cells = (row) =>
    row
      .split("|")
      .slice(1, -1)
      .map((cell) => cell.trim());
  for (const line of markdown.split("\n").map((text) => text.trim())) {
    if (line.startsWith("## ")) {
      sections.push({ title: line.slice(3), blocks: [] });
      continue;
    }
    // The title and introduction are for developers.
    const blocks = sections.at(-1)?.blocks;
    if (line === "" || blocks == null) continue;
    const last = blocks.at(-1);
    if (line.startsWith("### ")) {
      blocks.push({ type: "heading", text: line.slice(4) });
    } else if (line.startsWith("- ")) {
      blocks.push({ type: "question", text: line.slice(2) });
    } else if (!line.startsWith("|")) {
      blocks.push({ type: "paragraph", text: line });
    } else if (last?.type !== "table") {
      blocks.push({ type: "table", header: cells(line), rows: [] });
    } else if (!/^[|\s:-]+$/.test(line)) {
      last.rows.push(cells(line));
    }
  }
  return sections;
}

const capitalise = (text) => text[0].toUpperCase() + text.slice(1);

/** "3 times", "Once", or nothing if there is no number. */
const times = (count) =>
  count == null ? null : count === 1 ? "Once" : `${count} times`;

/**
 * The checklist as plain data. Each row to tick has a number and `covers`:
 * the content texts that ticking it approves.
 */
function buildChecklist({ lines, prayers, guides, questions }) {
  const lineNumbers = new Map();
  let number = 0;

  const row = (values, texts) => {
    const covers = texts.filter((text) => text?.status === "draft");
    const reviewed = texts.filter((text) => text?.status === "reviewed");
    return { ...values, number: ++number, covers, reviewed };
  };

  const lineRow = ({ line: id, repeat, cue }) => {
    const line = lines.find((item) => item.id === id);
    const when = [
      cue == null ? null : capitalise(cue.text),
      repeat == null ? null : times(repeat),
    ]
      .filter(Boolean)
      .join(", ");
    const firstSeen = lineNumbers.get(id);
    const result = row(
      { type: "line", line, when, sameWordsAs: firstSeen },
      firstSeen == null
        ? [line.arabic, line.transliteration, line.meaning, cue]
        : [cue],
    );
    if (firstSeen == null) lineNumbers.set(id, result.number);
    return result;
  };

  /** Said before, with nothing new about how: only its place is to check. */
  const isRepeat = ({ line, repeat, cue }) =>
    lineNumbers.has(line) && repeat == null && cue == null;

  const lineRows = (uses) => {
    const rows = [];
    for (let i = 0; i < uses.length; i++) {
      if (!isRepeat(uses[i])) {
        rows.push(lineRow(uses[i]));
        continue;
      }
      // One row for all the repeated lines in a row, such as a whole surah.
      const said = [];
      while (i < uses.length && isRepeat(uses[i])) {
        said.push(lineNumbers.get(uses[i++].line));
      }
      i--;
      const inOrder = said.every((n, k) => k === 0 || n === said[k - 1] + 1);
      const list =
        said.length > 2 && inOrder
          ? `${said[0]} to ${said.at(-1)}`
          : said.join(", ");
      const words = said.length === 1 ? "number" : "numbers";
      rows.push(
        row(
          { type: "again", text: `The words of ${words} ${list}.`, when: "" },
          [],
        ),
      );
    }
    return rows;
  };

  const stepRows = (step, withCount) => [
    row(
      {
        type: "step",
        title: step.title,
        instruction: step.instruction.text,
        source: step.instruction.source,
        position: step.position,
        when: withCount ? (times(step.times) ?? "No number given") : "",
      },
      [step.instruction],
    ),
    ...lineRows(step.lines),
  ];

  // Steps and whole rakahs already listed, in any of the prayers.
  const seen = new Map();
  const seenRakahs = new Map();
  const withoutPlace = (step) => ({ ...step, id: null, rakah: null });

  const prayerParts = (prayer) => {
    const parts = [];
    for (const step of prayer.steps) {
      const name = step.rakah === "closing" ? "closing" : `rakah ${step.rakah}`;
      const title = `${prayer.title}, ${name}`;
      if (parts.at(-1)?.title !== title) {
        parts.push({ title, rows: [] });
        const steps = prayer.steps.filter(({ rakah }) => rakah === step.rakah);
        const sameRakah = JSON.stringify(steps.map(withoutPlace));
        const earlierRakah = seenRakahs.get(sameRakah);
        if (earlierRakah == null) {
          seenRakahs.set(sameRakah, title);
        } else if (steps.length > 1) {
          parts.at(-1).isRepeat = true;
          parts.at(-1).rows.push(
            row(
              {
                type: "step",
                title,
                instruction: `The same as ${earlierRakah}.`,
                when: "",
              },
              steps.flatMap(({ instruction, lines: uses }) => [
                instruction,
                ...uses.map(({ cue }) => cue),
              ]),
            ),
          );
        }
      }
      if (parts.at(-1).isRepeat) continue;
      // A step exactly like an earlier one is one row, not all of its lines.
      const same = JSON.stringify(withoutPlace(step));
      const earlier = seen.get(same);
      if (earlier != null) {
        parts.at(-1).rows.push(
          row(
            {
              type: "step",
              title: step.title,
              instruction: `The same as number ${earlier} and the words under it.`,
              when: "",
            },
            [step.instruction, ...step.lines.map(({ cue }) => cue)],
          ),
        );
        continue;
      }
      const rows = stepRows(step, false);
      seen.set(same, rows[0].number);
      parts.at(-1).rows.push(...rows);
    }
    return parts;
  };

  /** Puts whole rakahs that come again, one after another, in one table. */
  const joinRepeats = (parts) => {
    const joined = [];
    for (const part of parts) {
      if (part.isRepeat && joined.at(-1)?.isRepeat) {
        joined.at(-1).rows.push(...part.rows);
      } else if (part.isRepeat) {
        joined.push({ ...part, title: "The same as earlier parts" });
      } else {
        joined.push(part);
      }
    }
    return joined;
  };

  const asked = parseQuestions(questions);
  const take = (title) => {
    const index = asked.findIndex((section) => section.title === title);
    return index < 0 ? [] : asked.splice(index, 1)[0].blocks;
  };
  const numbered = (blocks) =>
    blocks.map((block) => {
      if (block.type === "question") return { ...block, number: ++number };
      if (block.type !== "table") return block;
      const rows = block.rows.map((cells) => ({ cells, number: ++number }));
      return { ...block, rows };
    });

  const sections = [];
  if (prayers.length > 0) {
    sections.push({
      title: "The daily prayers",
      parts: joinRepeats(prayers.flatMap(prayerParts)),
      blocks: numbered(take("Prayer")),
    });
  }
  const questionsFor = {
    wudu: "Wudu",
    "learning-fatihah": "While Learning Al-Fatihah",
  };
  for (const guide of guides) {
    sections.push({
      title: guide.title,
      parts: [
        {
          rows: guide.steps.flatMap((step) =>
            stepRows(step, guide.id === "wudu"),
          ),
        },
      ],
      blocks: numbered(take(questionsFor[guide.id])),
    });
  }
  // Every other section, so that a new one can't be left out.
  for (const { title, blocks } of asked) {
    sections.push({ title, parts: [], blocks: numbered(blocks) });
  }
  return { sections, count: number };
}

/** Turns the checklist into a Word document. */
function toWord({ sections, count }) {
  const docx = require("docx");
  const { Paragraph, TextRun, TableCell, TableRow, WidthType } = docx;
  const GREY = "555555";
  // A4 on its side, less the margins, in twentieths of a point.
  const WIDTH = 15400;

  const text = (value, options = {}) =>
    new TextRun({ text: value, ...options });
  const link = (label, url) =>
    new docx.ExternalHyperlink({
      link: url,
      children: [text(label, { style: "Hyperlink" })],
    });
  const arabic = (value, size) =>
    text(value, {
      rightToLeft: true,
      font: "Amiri Quran",
      size,
      sizeComplexScript: size,
    });
  /** Text with [links](https://…) and _italics_. Amiri Quran has no ﷺ. */
  const inline = (value, options = {}) =>
    value
      .split(/(\[[^\]]+\]\([^)]+\)|(?<=\s)_[^_]+_|ﷺ)/)
      .filter(Boolean)
      .map((part) => {
        const found = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part);
        if (found) return link(found[1], found[2]);
        if (part === "ﷺ") return text(part, { ...options, font: "Arial" });
        return /^_.+_$/.test(part)
          ? text(part.slice(1, -1), { ...options, italics: true })
          : text(part, options);
      });
  const para = (children, options = {}) =>
    new Paragraph({ spacing: { after: 80 }, ...options, children });
  const heading = (value, level, options = {}) =>
    new Paragraph({
      heading: level,
      keepNext: true,
      children: [text(value)],
      ...options,
    });

  const cell = (children, width, options = {}) =>
    new TableCell({
      children,
      width: { size: width, type: WidthType.DXA },
      margins: { top: 80, bottom: 80, left: 110, right: 110 },
      ...options,
    });
  const table = (header, widths, rows) =>
    new docx.Table({
      width: { size: WIDTH, type: WidthType.DXA },
      columnWidths: widths,
      layout: docx.TableLayoutType.FIXED,
      rows: [
        new TableRow({
          tableHeader: true,
          cantSplit: true,
          children: header.map((label, index) =>
            cell([para([text(label, { bold: true })])], widths[index], {
              shading: { fill: "D5EEEB" },
            }),
          ),
        }),
        ...rows,
      ],
    });
  const correctCell = ({ covers = [], reviewed = [] }) => [
    para(
      covers.length === 0 && reviewed.length > 0
        ? [text("Already reviewed")]
        : [],
    ),
  ];

  const lineCells = ({ line, sameWordsAs }) => {
    if (sameWordsAs != null) {
      return [
        [para([text(`The words of number ${sameWordsAs}.`)])],
        [para([text(line.transliteration.text, { italics: true })])],
      ];
    }
    const grading =
      line.grading == null
        ? ""
        : `. ${line.grading.grade} (${line.grading.by})`;
    return [
      [
        new Paragraph({
          bidirectional: true,
          spacing: { after: 80 },
          children: [arabic(line.arabic.text, 36)],
        }),
      ],
      [
        para([text(line.transliteration.text, { italics: true })]),
        para([text(line.meaning.text)]),
        para([
          link(
            line.source.type === "quran"
              ? `Qur'an ${line.source.reference}`
              : line.source.reference,
            line.source.url,
          ),
          text(grading, { size: 18, color: GREY }),
        ]),
      ],
    ];
  };

  const picture = (position) =>
    para(
      [
        new docx.ImageRun({
          type: "png",
          data: fs.readFileSync(path.join(PICTURES, `${position}.png`)),
          transformation: { width: 74, height: 75 },
          altText: {
            name: position,
            title: position,
            description: `The app's drawing: ${position.replaceAll("-", " ")}`,
          },
        }),
      ],
      { keepNext: true },
    );

  const contentWidths = [700, 4400, 4600, 1600, 1100, 3000];
  const contentRow = (row) => {
    const isStep = row.type === "step";
    const options = isStep ? { shading: { fill: "F3F6F6" } } : {};
    const cells = isStep
      ? [
          [
            para(inline(row.title, { bold: true })),
            ...(row.position ? [picture(row.position)] : []),
          ],
          [
            para(inline(row.instruction)),
            ...(row.source
              ? [para([link(row.source.name, row.source.url)])]
              : []),
          ],
        ]
      : row.type === "again"
        ? [[para([text(row.text)])], [para([])]]
        : lineCells(row);
    return new TableRow({
      cantSplit: true,
      children: [
        [para([text(String(row.number))])],
        ...cells,
        [para([text(row.when)])],
        correctCell(row),
        [para([])],
      ].map((children, index) => cell(children, contentWidths[index], options)),
    });
  };

  const blocksToWord = (blocks) => {
    const result = [];
    const gap = () => para([], { spacing: { after: 0 } });
    for (let i = 0; i < blocks.length; i++) {
      const block = blocks[i];
      if (block.type === "heading") {
        result.push(heading(block.text, docx.HeadingLevel.HEADING_2));
      } else if (block.type === "paragraph") {
        result.push(para(inline(block.text)));
      } else if (block.type === "table") {
        const widths = [700, 5400, 3100, 1000, 1200, 4000];
        const rows = block.rows.map(
          ({ cells, number }) =>
            new TableRow({
              cantSplit: true,
              children: [
                [para([text(String(number))])],
                ...cells.map((value) => [para(inline(value))]),
                [para([])],
                [para([])],
              ].map((children, index) => cell(children, widths[index])),
            }),
        );
        result.push(
          table(
            ["No.", ...block.header, "Correct?", "Correction"],
            widths,
            rows,
          ),
          gap(),
        );
      } else {
        const group = [];
        while (blocks[i]?.type === "question") group.push(blocks[i++]);
        i--;
        const widths = [700, 7700, 7000];
        const rows = group.map(
          (question) =>
            new TableRow({
              cantSplit: true,
              children: [
                [para([text(String(question.number))])],
                [para(inline(question.text))],
                [para([])],
              ].map((children, index) => cell(children, widths[index])),
            }),
        );
        result.push(
          table(["No.", "Question", "Your answer"], widths, rows),
          gap(),
        );
      }
    }
    return result;
  };

  const field = (label) =>
    new TableRow({
      children: [
        cell([para([text(label, { bold: true })])], 6000),
        cell([para([])], 9400),
      ],
    });

  const children = [
    heading("Inabah: religious review", docx.HeadingLevel.TITLE),
    para([
      text(
        "Inabah is a free, offline app that helps people learn to pray, for people new to Islam, returning to it or already practising. It follows the Hanafi school first. The person who makes it is a developer, not a scholar, so nothing below is released to the public until someone with knowledge has checked it.",
      ),
    ]),
    heading("How to fill this in", docx.HeadingLevel.HEADING_2),
    ...[
      "Write “yes” under “Correct?” if everything in that row is right: the Arabic, the transliteration, the meaning, the instruction, the drawing, and when and how many times it is said.",
      "If anything is wrong, write what it should be under “Correction”. A few words are enough.",
      "The questions after each table are points the sources didn't settle. A short answer is enough, and “leave it out” is a good answer too.",
      "Leave a row blank if you would rather not answer it. You can do one section at a time.",
      `The rows are numbered 1 to ${count}, so you can also answer by number in a message.`,
    ].map((item) => para([text(item)], { bullet: { level: 0 } })),
    new docx.Table({
      width: { size: WIDTH, type: WidthType.DXA },
      columnWidths: [6000, 9400],
      layout: docx.TableLayoutType.FIXED,
      rows: [
        field("Your name"),
        field("Your role or training"),
        field("Date"),
        field("The app says who reviewed it. May it name you, and how?"),
      ],
    }),
  ];

  sections.forEach((section, index) => {
    children.push(
      heading(`${index + 1}. ${section.title}`, docx.HeadingLevel.HEADING_1, {
        pageBreakBefore: section.parts.length > 0,
      }),
    );
    // What the questions file says first about a section, such as its source,
    // goes above the rows from the app.
    const blocks = [...section.blocks];
    if (section.parts.length > 0) {
      while (blocks[0]?.type === "paragraph") {
        children.push(para(inline(blocks.shift().text)));
      }
    }
    for (const part of section.parts) {
      if (part.title) {
        children.push(heading(part.title, docx.HeadingLevel.HEADING_2));
      }
      children.push(
        table(
          [
            "No.",
            "Step or words",
            "In English",
            "When, how often",
            "Correct?",
            "Correction",
          ],
          contentWidths,
          part.rows.map(contentRow),
        ),
        para([], { spacing: { after: 0 } }),
      );
    }
    if (section.parts.length > 0 && blocks.length > 0) {
      children.push(heading("Questions", docx.HeadingLevel.HEADING_2));
    }
    children.push(...blocksToWord(blocks));
  });
  children.push(
    heading("Anything else", docx.HeadingLevel.HEADING_1),
    para([
      text(
        "Is anything missing that a beginner needs, or is there anything you would advise against?",
      ),
    ]),
    new docx.Table({
      width: { size: WIDTH, type: WidthType.DXA },
      columnWidths: [WIDTH],
      rows: [
        new TableRow({
          height: { value: 2000, rule: docx.HeightRule.ATLEAST },
          children: [cell([para([])], WIDTH)],
        }),
      ],
    }),
  );

  return docx.Packer.toBuffer(
    new docx.Document({
      title: "Inabah: religious review",
      creator: "Inabah",
      styles: {
        default: { document: { run: { font: "Calibri", size: 22 } } },
      },
      // The app's own font, so that the Arabic looks as it does in the app.
      fonts: [{ name: "Amiri Quran", data: fs.readFileSync(FONT) }],
      sections: [
        {
          properties: {
            page: {
              size: {
                width: 11906,
                height: 16838,
                orientation: docx.PageOrientation.LANDSCAPE,
              },
              margin: { top: 720, bottom: 720, left: 720, right: 720 },
            },
          },
          footers: {
            default: new docx.Footer({
              children: [
                para(
                  [
                    new TextRun({
                      children: [docx.PageNumber.CURRENT],
                      color: GREY,
                    }),
                  ],
                  { alignment: docx.AlignmentType.CENTER },
                ),
              ],
            }),
          },
          children,
        },
      ],
    }),
  );
}

if (require.main === module) {
  const checklist = buildChecklist(readContent());
  const file = path.join(ROOT, "review-checklist.docx");
  toWord(checklist).then((buffer) => {
    fs.writeFileSync(file, buffer);
    console.log(`Wrote ${file}: ${checklist.count} rows and questions.`);
  });
}

module.exports = { PICTURES, buildChecklist, parseQuestions, readContent };
