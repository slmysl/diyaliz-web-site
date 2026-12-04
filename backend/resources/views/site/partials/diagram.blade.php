@if ($diagram)
    <div data-diagram class="overflow-x-auto rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <script type="application/json" data-diagram-json>@json($diagram)</script>
        <div data-diagram-canvas class="mx-auto w-max"></div>
        <ul data-diagram-fallback class="space-y-1 text-sm text-slate-700">
            @include('site.partials.diagram-node', ['node' => $diagram['root']])
        </ul>
    </div>
@else
    <p class="rounded-2xl border border-slate-200 bg-white p-6 text-center text-slate-600">Şema henüz hazırlanmadı.</p>
@endif
