import { jest, describe, beforeEach, it, expect } from "@jest/globals";
import createError from "http-errors";

const mockUpsert = jest.fn<(...args: unknown[]) => Promise<unknown>>();
const mockFindUnique = jest.fn<(...args: unknown[]) => Promise<unknown>>();

jest.unstable_mockModule("../../src/lib/prisma.ts", () => ({
  prisma: {
    userPreferences: { upsert: mockUpsert, findUnique: mockFindUnique },
  },
}));

const { UpdatePreferencesService, GetPreferencesService } =
  await import("../../src/services/preferences.service");

const USER_ID = "user-1";

describe("preferences service", () => {
  beforeEach(() => {
    mockUpsert.mockReset();
    mockFindUnique.mockReset();
  });

  describe("UpdatePreferencesService", () => {
    it("upserts the provided preferences and returns null", async () => {
      mockUpsert.mockResolvedValueOnce({ id: 1, currency: "USD" });

      const result = await UpdatePreferencesService(USER_ID, {
        currency: "USD",
      });

      expect(result).toBeNull();
      expect(mockUpsert).toHaveBeenCalledWith({
        where: { userId: USER_ID },
        update: { currency: "USD" },
        create: { currency: "USD", userId: USER_ID },
      });
    });

    it("throws a 500 error when the body fails schema validation", async () => {
      await expect(
        // @ts-expect-error deliberately missing required fields
        UpdatePreferencesService(USER_ID, {} as unknown),
      ).rejects.toMatchObject({ status: 500 });
    });

    it("rethrows http errors from the upsert", async () => {
      mockUpsert.mockRejectedValueOnce(createError(409, "conflict"));

      await expect(
        UpdatePreferencesService(USER_ID, { currency: "USD" }),
      ).rejects.toMatchObject({ status: 409 });
    });

    it("throws a 500 error when the upsert fails", async () => {
      mockUpsert.mockRejectedValueOnce(new Error("db connection failed"));

      await expect(
        UpdatePreferencesService(USER_ID, { currency: "USD" }),
      ).rejects.toMatchObject({ status: 500 });
    });
  });

  describe("GetPreferencesService", () => {
    it("returns the user's preferences", async () => {
      const preference = { id: 1, currency: "USD" };
      mockFindUnique.mockResolvedValueOnce(preference);

      const result = await GetPreferencesService(USER_ID);

      expect(result).toEqual(preference);
      expect(mockFindUnique).toHaveBeenCalledWith({
        where: { userId: USER_ID },
        omit: { userId: true },
      });
    });

    it("returns null when the user has no preferences row", async () => {
      mockFindUnique.mockResolvedValueOnce(null);

      await expect(GetPreferencesService(USER_ID)).resolves.toBeNull();
    });

    it("throws a 500 error when the query fails", async () => {
      mockFindUnique.mockRejectedValueOnce(new Error("db connection failed"));

      await expect(GetPreferencesService(USER_ID)).rejects.toMatchObject({
        status: 500,
      });
    });
  });
});
