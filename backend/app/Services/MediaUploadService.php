<?php

namespace App\Services;

use Illuminate\Http\UploadedFile;
use RuntimeException;

final class MediaUploadService
{
    private const MAX_BYTES = 5_242_880;
    private const MAX_PIXELS = 25_000_000;

    /** @return array{imageUrl:string,filename:string} */
    public function store(UploadedFile $file, string $category): array
    {
        if (! in_array($category, ['blog', 'doctors', 'gallery', 'branding', 'pages'], true)) throw new RuntimeException('Unsupported media category.');
        if (! $file->isValid() || $file->getSize() < 1 || $file->getSize() > self::MAX_BYTES) throw new RuntimeException('Görsel boş olamaz ve en fazla 5 MB olabilir.');
        $input = file_get_contents($file->getRealPath());
        if (! is_string($input)) throw new RuntimeException('Görsel okunamadı.');
        $info = @getimagesizefromstring($input);
        $allowed = [IMAGETYPE_JPEG, IMAGETYPE_PNG, IMAGETYPE_WEBP];
        if (! is_array($info) || ! in_array($info[2] ?? null, $allowed, true)) throw new RuntimeException('Yalnızca JPEG, PNG veya WebP görselleri yüklenebilir.');
        $width = (int) ($info[0] ?? 0); $height = (int) ($info[1] ?? 0);
        if ($width < 1 || $height < 1 || $width * $height > self::MAX_PIXELS) throw new RuntimeException('Görsel boyutları izin verilen sınırı aşıyor.');
        $source = @imagecreatefromstring($input);
        if (! $source) throw new RuntimeException('Görsel dosyası okunamadı.');

        try {
            $this->applyOrientation($source, $file, $info[2]);
            $maxWidth = match ($category) { 'gallery' => 1800, 'branding' => 2400, default => 1600 };
            $maxHeight = match ($category) { 'gallery' => 1400, default => 1600 };
            $ratio = min(1, $maxWidth / imagesx($source), $maxHeight / imagesy($source));
            $targetWidth = max(1, (int) floor(imagesx($source) * $ratio));
            $targetHeight = max(1, (int) floor(imagesy($source) * $ratio));
            $target = imagecreatetruecolor($targetWidth, $targetHeight);
            imagealphablending($target, false); imagesavealpha($target, true);
            $transparent = imagecolorallocatealpha($target, 0, 0, 0, 127); imagefilledrectangle($target, 0, 0, $targetWidth, $targetHeight, $transparent);
            imagecopyresampled($target, $source, 0, 0, 0, 0, $targetWidth, $targetHeight, imagesx($source), imagesy($source));
            ob_start(); $encoded = imagewebp($target, null, match ($category) { 'gallery' => 84, 'branding' => 86, default => 82 }); $output = ob_get_clean(); imagedestroy($target);
            if (! $encoded || ! is_string($output) || $output === '') throw new RuntimeException('Görsel WebP biçimine dönüştürülemedi.');
        } finally {
            imagedestroy($source);
        }

        $root = rtrim((string) config('media.root'), DIRECTORY_SEPARATOR);
        $directory = $root.DIRECTORY_SEPARATOR.$category;
        if (! is_dir($directory) && ! @mkdir($directory, 0750, true) && ! is_dir($directory)) throw new RuntimeException('Görsel depolama alanı kullanılamıyor.');
        $filename = bin2hex(random_bytes(16)).'.webp'; $path = $directory.DIRECTORY_SEPARATOR.$filename;
        $handle = @fopen($path, 'x+b');
        if (! $handle) throw new RuntimeException('Görsel dosyası güvenli biçimde oluşturulamadı.');
        try { if (fwrite($handle, $output) !== strlen($output)) throw new RuntimeException('Görsel dosyası yazılamadı.'); fflush($handle); }
        finally { fclose($handle); }

        return ['imageUrl' => '/uploads/'.$category.'/'.$filename, 'filename' => $filename];
    }

    private function applyOrientation(&$image, UploadedFile $file, int $type): void
    {
        if ($type !== IMAGETYPE_JPEG || ! function_exists('exif_read_data')) return;
        $exif = @exif_read_data($file->getRealPath()); $orientation = (int) ($exif['Orientation'] ?? 1);
        if ($orientation === 3) $image = imagerotate($image, 180, 0);
        elseif ($orientation === 6) $image = imagerotate($image, -90, 0);
        elseif ($orientation === 8) $image = imagerotate($image, 90, 0);
    }
}
