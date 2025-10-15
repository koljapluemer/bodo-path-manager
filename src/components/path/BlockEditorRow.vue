<script setup lang="ts">
import { computed } from 'vue'
import type { EditorLearningPathStepBlock } from '../../types'
import { ChevronDown, ChevronUp, Trash2 } from 'lucide-vue-next'

const props = defineProps<{
  block: EditorLearningPathStepBlock
  index: number
  totalBlocks: number
}>()

const emit = defineEmits<{
  (event: 'dirty'): void
  (event: 'move', direction: 'up' | 'down'): void
  (event: 'remove'): void
  (event: 'change-type', type: 'text' | 'image'): void
}>()

const isFirst = computed(() => props.index === 0)
const isLast = computed(() => props.index === props.totalBlocks - 1)
</script>

<template>
  <div class="rounded-lg border border-base-300 bg-base-100 p-4 space-y-3">
    <div class="flex items-center justify-between gap-3">
      <div class="flex items-center gap-3">
        <select
          v-model="block.blockType"
          class="select select-bordered select-sm"
          @change="() => { emit('change-type', block.blockType); emit('dirty') }"
        >
          <option value="text">Text block</option>
          <option value="image">Image block</option>
        </select>
        <span class="text-xs text-base-content/60">Order #{{ block.order }}</span>
      </div>
      <div class="flex items-center gap-2">
        <button
          type="button"
          class="btn btn-ghost btn-xs"
          :disabled="isFirst"
          @click="emit('move', 'up')"
        >
          <ChevronUp class="size-4" />
        </button>
        <button
          type="button"
          class="btn btn-ghost btn-xs"
          :disabled="isLast"
          @click="emit('move', 'down')"
        >
          <ChevronDown class="size-4" />
        </button>
        <button type="button" class="btn btn-ghost btn-xs text-error" @click="emit('remove')">
          <Trash2 class="size-4" />
        </button>
      </div>
    </div>

    <div class="space-y-3">
      <div v-if="block.blockType === 'text'" class="space-y-2">
        <label class="label label-text text-sm">Body</label>
        <textarea
          v-model="block.text"
          class="textarea textarea-bordered w-full"
          rows="4"
          placeholder="Write the content for this block..."
          @input="emit('dirty')"
        />
      </div>
      <div v-else class="space-y-2">
        <label class="label label-text text-sm">Image URL</label>
        <input
          v-model="block.image"
          type="text"
          class="input input-bordered w-full"
          placeholder="https://example.com/image.png"
          @input="emit('dirty')"
        />
      </div>
      <div class="space-y-2">
        <label class="label label-text text-sm">Caption</label>
        <input
          v-model="block.caption"
          type="text"
          class="input input-bordered w-full"
          placeholder="Optional caption"
          @input="emit('dirty')"
        />
      </div>
    </div>
  </div>
</template>
