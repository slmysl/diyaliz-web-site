import { copyFile, lstat, realpath, rename, stat, unlink } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { constants } from "node:fs";
import path from "node:path";

export type GalleryAssetReferences = {
  gallery: number;
  doctors: number;
  blogPosts: number;
  faq: number;
};

export type StagedGalleryUpload = {
  targetPath: string;
  stagedPath: string;
};

export function canDeleteGalleryAsset(references: GalleryAssetReferences) {
  return references.gallery === 0 && references.doctors === 0 && references.blogPosts === 0 && references.faq === 0;
}

function isWithin(parent: string, candidate: string) {
  const relative = path.relative(parent, candidate);
  return relative !== "" && relative !== ".." && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative);
}

function isMissingFile(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === "ENOENT";
}

/** Returns only a lexically confined gallery upload path; external assets are not disk files. */
export function resolveGalleryUploadPath(imageUrl: string, publicRoot = path.join(process.cwd(), "public")) {
  const prefix = "/uploads/gallery/";
  if (!imageUrl.startsWith(prefix)) return null;

  let filename: string;
  try {
    filename = decodeURIComponent(imageUrl.slice(prefix.length));
  } catch {
    throw new Error("Invalid gallery upload path");
  }

  if (
    !filename ||
    filename === "." ||
    filename === ".." ||
    filename.includes("/") ||
    filename.includes("\\") ||
    filename.includes("\0") ||
    filename.includes("?") ||
    filename.includes("#") ||
    path.basename(filename) !== filename
  ) {
    throw new Error("Unsafe gallery upload path");
  }

  const galleryRoot = path.resolve(publicRoot, "uploads", "gallery");
  const filePath = path.resolve(galleryRoot, filename);
  if (!isWithin(galleryRoot, filePath)) throw new Error("Unsafe gallery upload path");
  return filePath;
}

/** Atomically moves a gallery asset aside so the database deletion can be rolled back safely. */
export async function stageGalleryUpload(imageUrl: string, publicRoot = path.join(process.cwd(), "public")) {
  const targetPath = resolveGalleryUploadPath(imageUrl, publicRoot);
  if (!targetPath) return null;

  let publicRealPath: string;
  let uploadRealPath: string;
  let galleryRealPath: string;
  try {
    publicRealPath = await realpath(/*turbopackIgnore: true*/ publicRoot);
    uploadRealPath = await realpath(path.join(publicRealPath, "uploads"));
    galleryRealPath = await realpath(path.join(uploadRealPath, "gallery"));
  } catch (error) {
    if (isMissingFile(error)) return null;
    throw error;
  }

  if (!isWithin(publicRealPath, uploadRealPath) || !isWithin(uploadRealPath, galleryRealPath)) {
    throw new Error("Gallery upload directory is outside the uploads folder");
  }

  let fileRealPath: string;
  try {
    fileRealPath = await realpath(targetPath);
  } catch (error) {
    if (isMissingFile(error)) return null;
    throw error;
  }
  if (!isWithin(galleryRealPath, fileRealPath)) {
    throw new Error("Gallery upload file is outside the gallery folder");
  }

  const fileInfo = await stat(targetPath);
  if (!fileInfo.isFile()) throw new Error("Gallery upload path is not a regular file");

  const stagedPath = path.join(path.dirname(targetPath), `.${path.basename(targetPath)}.${randomUUID()}.deleting`);
  await rename(targetPath, stagedPath);
  return { targetPath, stagedPath } satisfies StagedGalleryUpload;
}

export async function restoreStagedGalleryUpload(staged: StagedGalleryUpload) {
  try {
    await lstat(staged.targetPath);
    throw new Error("Cannot restore staged gallery file because the original path is occupied");
  } catch (error) {
    if (!isMissingFile(error)) throw error;
  }
  try {
    await rename(staged.stagedPath, staged.targetPath);
  } catch (renameError) {
    try {
      await copyFile(staged.stagedPath, staged.targetPath, constants.COPYFILE_EXCL);
    } catch (copyError) {
      throw new AggregateError([renameError, copyError], "Unable to restore the staged gallery upload");
    }
  }
}

export async function removeStagedGalleryUpload(staged: StagedGalleryUpload) {
  try {
    await unlink(staged.stagedPath);
    return true;
  } catch (error) {
    if (isMissingFile(error)) return false;
    throw error;
  }
}

