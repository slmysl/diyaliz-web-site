<li>
    <span class="font-semibold">{{ str_replace("\n", ' ', $node['label']) }}</span>
    @if (! empty($node['children']))
        <ul class="ml-5 mt-1 space-y-1 border-l border-slate-200 pl-3">
            @foreach ($node['children'] as $child)
                @include('site.partials.diagram-node', ['node' => $child])
            @endforeach
        </ul>
    @endif
</li>
