/*
  Warnings:

  - You are about to drop the column `foto` on the `Usuarios` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "Usuarios" DROP COLUMN "foto",
ADD COLUMN     "fotoPerfil" TEXT;
