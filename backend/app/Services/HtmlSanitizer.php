<?php

namespace App\Services;

use Dom\Element;
use Dom\HTMLDocument;
use Dom\Node;

/**
 * Yönetici editöründen gelen HTML'i izin listesiyle temizler.
 */
class HtmlSanitizer
{
    private const ALLOWED_TAGS = [
        'p', 'br', 'hr', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
        'strong', 'b', 'em', 'i', 'u', 's', 'strike', 'del', 'code', 'pre',
        'ul', 'ol', 'li', 'blockquote', 'a',
    ];

    /** İçeriğiyle birlikte atılan etiketler. */
    private const DROPPED_TAGS = [
        'script', 'style', 'iframe', 'object', 'embed', 'svg', 'math', 'template', 'noscript',
        'img', 'video', 'audio', 'form', 'input', 'button', 'textarea', 'select',
    ];

    private const ALIGN_VALUES = ['left', 'center', 'right', 'justify'];

    /** Göreli yol "/" ile başlar ama "//" veya "/\" değil (tarayıcılar "\" karakterini "/" sayar). */
    private const SAFE_HREF = '#^(https?:|mailto:|tel:|/(?![/\x5c])|\#)#i';

    public function clean(string $html): string
    {
        if (trim($html) === '') {
            return '';
        }

        return $this->useModernParser() ? $this->cleanWithHtml5Parser($html) : $this->cleanWithLegacyParser($html);
    }

    /** PHP 8.4+ HTML5 ayrıştırıcısı varsa onu kullan; yoksa \DOMDocument (libxml) yolu. */
    protected function useModernParser(): bool
    {
        return class_exists(HTMLDocument::class);
    }

    private function cleanWithHtml5Parser(string $html): string
    {
        $source = HTMLDocument::createFromString('<!DOCTYPE html><body>'.$html, LIBXML_NOERROR);
        $target = HTMLDocument::createFromString('<!DOCTYPE html><body></body>', LIBXML_NOERROR);

        if ($source->body === null || $target->body === null) {
            return '';
        }

        $this->copyChildren($source->body, $target->body, $target);

        return $target->body->innerHTML;
    }

    /** PHP < 8.4: libxml HTML ayrıştırıcısı; UTF-8 bildirimi Türkçe karakterleri korur. */
    private function cleanWithLegacyParser(string $html): string
    {
        $source = new \DOMDocument('1.0', 'UTF-8');
        $flags = LIBXML_HTML_NOIMPLIED | LIBXML_HTML_NODEFDTD | LIBXML_NOERROR | LIBXML_NOWARNING;
        if (! $source->loadHTML('<?xml encoding="UTF-8"><body>'.$html.'</body>', $flags)) {
            return '';
        }
        $body = $source->getElementsByTagName('body')->item(0);
        if ($body === null) {
            return '';
        }

        $target = new \DOMDocument('1.0', 'UTF-8');
        $container = $target->appendChild($target->createElement('body'));
        $this->copyChildren($body, $container, $target);

        $out = '';
        foreach ($container->childNodes as $child) {
            $out .= $target->saveHTML($child);
        }

        return $out;
    }

    /** İzin listesi yürüyüşü; iki ayrıştırıcının düğümleri için ortak. */
    private function copyChildren(Node|\DOMNode $from, Node|\DOMNode $into, HTMLDocument|\DOMDocument $doc): void
    {
        foreach ($from->childNodes as $child) {
            if ($child->nodeType === XML_TEXT_NODE || $child->nodeType === XML_CDATA_SECTION_NODE) {
                $into->appendChild($doc->createTextNode($child->nodeValue ?? ''));
                continue;
            }
            if (! $child instanceof Element && ! $child instanceof \DOMElement) {
                continue; // yorum, işlem yönergesi vb.
            }

            $tag = strtolower($child->localName);
            if (in_array($tag, self::DROPPED_TAGS, true)) {
                continue;
            }
            if (! in_array($tag, self::ALLOWED_TAGS, true)) {
                $this->copyChildren($child, $into, $doc);
                continue;
            }

            $copy = $doc->createElement($tag);
            $this->copyAttributes($child, $copy, $tag);
            $this->copyChildren($child, $copy, $doc);
            $into->appendChild($copy);
        }
    }

    private function copyAttributes(Element|\DOMElement $from, Element|\DOMElement $to, string $tag): void
    {
        if ($tag === 'a') {
            $href = trim((string) $from->getAttribute('href'));
            // Kontrol karakterleri (sekme, satır sonu) tarayıcıda silinir ve "/<sekme>/x" → "//x" olur: reddet.
            if ($href !== '' && preg_match(self::SAFE_HREF, $href) === 1 && preg_match('/[\x00-\x1f\x7f]/', $href) !== 1) {
                $to->setAttribute('href', $href);
                $to->setAttribute('rel', 'noopener noreferrer');
                if (strtolower(trim((string) $from->getAttribute('target'))) === '_blank') {
                    $to->setAttribute('target', '_blank');
                }
            }

            return;
        }

        if (in_array($tag, ['p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6'], true)) {
            $align = $this->textAlign((string) $from->getAttribute('style'));
            if ($align !== null) {
                $to->setAttribute('style', 'text-align:'.$align);
            }
        }
    }

    private function textAlign(string $style): ?string
    {
        foreach (explode(';', $style) as $declaration) {
            [$name, $value] = array_pad(explode(':', $declaration, 2), 2, '');
            if (strtolower(trim($name)) === 'text-align') {
                $value = strtolower(trim($value));

                return in_array($value, self::ALIGN_VALUES, true) ? $value : null;
            }
        }

        return null;
    }
}
