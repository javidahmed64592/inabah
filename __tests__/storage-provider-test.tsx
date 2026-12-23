import { render, screen } from "@testing-library/react-native";
import { Text } from "react-native";

import type { Db } from "@/storage/db";
import { migrate } from "@/storage/migrations";
import { StorageProvider, useDb } from "@/storage/storage-provider";

import { openNodeDb } from "../test-utils/node-db";

function ShowsDb() {
  const db = useDb();
  return <Text>{db ? "has the database" : "no database"}</Text>;
}

async function openMigrated(): Promise<Db> {
  const db = openNodeDb();
  await migrate(db);
  return db;
}

describe("<StorageProvider />", () => {
  test("shows the app once the database is open", async () => {
    const onSettled = jest.fn();
    await render(
      <StorageProvider open={openMigrated} onSettled={onSettled}>
        <ShowsDb />
      </StorageProvider>,
    );

    expect(await screen.findByText("has the database")).toBeOnTheScreen();
    expect(onSettled).toHaveBeenCalledTimes(1);
  });

  test("says the data couldn't be opened, and that nothing was deleted", async () => {
    const onSettled = jest.fn();
    const failing = () => Promise.reject(new Error("migration 2 failed"));
    await render(
      <StorageProvider open={failing} onSettled={onSettled}>
        <ShowsDb />
      </StorageProvider>,
    );

    expect(
      await screen.findByRole("header", {
        name: "Inabah couldn't open your saved data",
      }),
    ).toBeOnTheScreen();
    expect(screen.getByText(/Nothing has been deleted/)).toBeOnTheScreen();
    expect(screen.queryByText("has the database")).toBeNull();
    expect(onSettled).toHaveBeenCalledTimes(1);
  });

  test("useDb needs a provider", async () => {
    jest.spyOn(console, "error").mockImplementation(() => {});

    await expect(render(<ShowsDb />)).rejects.toThrow(
      /useDb must be used inside <StorageProvider>/,
    );
  });
});
