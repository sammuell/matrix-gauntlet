<script lang="ts">
  /** A matrix SVG drawn by tools/gauntlet, named without describing its content (FR-041). */
  let { svg, alt }: { svg: string; alt: string } = $props();
</script>

<div class="picture matrix" role="img" aria-label={alt}>{@html svg}</div>

<style>
  .matrix {
    margin: 8px 0;
  }
</style>
