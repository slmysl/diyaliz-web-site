@php($icon = \App\Support\SiteBrand::favicon($faviconUrl ?? null))
<link rel="icon" href="{{ $icon['href'] }}"@if($icon['type']) type="{{ $icon['type'] }}"@endif>
@if($icon['appleTouch'])
<link rel="apple-touch-icon" href="{{ $icon['appleTouch'] }}">
@endif
