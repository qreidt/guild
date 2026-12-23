<template>
  <div class="flex h-screen flex-col bg-shell font-semibold text-shell-ink">
    <header class="flex h-16 shrink-0 items-center gap-4 pr-5 pl-3">
      <slot name="header" />
    </header>

    <div class="flex min-h-0 flex-1">
      <nav aria-label="Buildings and people" class="w-58 shrink-0 overflow-y-auto px-2.5 pt-1.5 pb-3">
        <slot name="left-menu" />
      </nav>

      <main class="relative min-w-0 flex-1 overflow-hidden bg-grass">
        <slot />
      </main>
    </div>

    <footer class="flex h-15 shrink-0 items-center justify-between gap-4 px-5 pb-1">
      <slot name="footer" />
    </footer>
  </div>
</template>
