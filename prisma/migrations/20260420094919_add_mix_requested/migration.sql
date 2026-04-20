-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Session" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "deviceId" TEXT NOT NULL,
    "strength" TEXT NOT NULL,
    "description" TEXT,
    "mixNotes" TEXT,
    "ingredients" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "mixRequested" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Session_deviceId_fkey" FOREIGN KEY ("deviceId") REFERENCES "Device" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_Session" ("createdAt", "description", "deviceId", "id", "ingredients", "isActive", "mixNotes", "strength", "updatedAt") SELECT "createdAt", "description", "deviceId", "id", "ingredients", "isActive", "mixNotes", "strength", "updatedAt" FROM "Session";
DROP TABLE "Session";
ALTER TABLE "new_Session" RENAME TO "Session";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
