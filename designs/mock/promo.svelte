<!--
	A sample promotion as a designer might author it. In the app this content is untrusted and
	renders inside the sandboxed frame; here it is inlined so designs can show a realistic message.
-->
<div class="bg-[#f6efe6] text-stone-900">
	<div class="bg-linear-to-br from-amber-200 via-orange-300 to-orange-500 px-8 py-16 text-center">
		<p class="text-xs font-semibold tracking-[0.3em] text-stone-900/70 uppercase">
			Alder &amp; Oak
		</p>
		<h2 class="mt-4 font-serif text-4xl leading-tight font-semibold text-balance sm:text-5xl">
			The Autumn Table
		</h2>
		<p class="mx-auto mt-4 max-w-md text-stone-900/80">
			Six new pieces in solid oak, made to order and delivered before the holidays.
		</p>
		<span
			class="mt-8 inline-block rounded-full bg-stone-900 px-6 py-3 text-sm font-medium text-white"
		>
			Shop the collection
		</span>
	</div>
	<div class="grid gap-4 p-8 sm:grid-cols-3">
		{#each [{ name: 'Harvest dining table', price: '$1,480', was: '$1,850', art: 'from-stone-200 to-stone-400' }, { name: 'Spindle chair, set of 2', price: '$520', was: '$650', art: 'from-amber-100 to-amber-300' }, { name: 'Long bench', price: '$392', was: '$490', art: 'from-orange-100 to-orange-300' }] as item (item.name)}
			<div>
				<div class="aspect-square rounded-xl bg-linear-to-br {item.art}"></div>
				<p class="mt-3 text-sm font-medium">{item.name}</p>
				<p class="text-sm text-stone-600">{item.price} <s class="text-stone-400">{item.was}</s></p>
			</div>
		{/each}
	</div>
	<p class="px-8 pb-10 text-center text-xs text-stone-500">
		Offer ends October 31. You are receiving this because you follow Alder &amp; Oak.
	</p>
</div>
