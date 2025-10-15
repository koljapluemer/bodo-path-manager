<script setup lang="ts">
import { computed } from 'vue'
import {
  ChevronDown,
  ChevronUp,
  PlusCircle,
  Trash2
} from 'lucide-vue-next'
import type { EditorLearningPathStep } from '../../types'
import BlockEditorRow from './BlockEditorRow.vue'

const props = defineProps<{
  step: EditorLearningPathStep
  index: number
  totalSteps: number
}>()

const emit = defineEmits<{
  (event: 'dirty'): void
  (event: 'move', direction: 'up' | 'down'): void
  (event: 'remove'): void
  (event: 'toggle'): void
  (event: 'add-block', type: 'text' | 'image'): void
  (event: 'remove-block', blockId: string): void
  (event: 'move-block', payload: { blockId: string; direction: 'up' | 'down' }): void
  (event: 'change-block-type', payload: { blockId: string; type: 'text' | 'image' }): void
}>()

const isFirst = computed(() => props.index === 0)
const isLast = computed(() => props.index === props.totalSteps - 1)
</script>

<template>
  <div class="card bg-base-100 shadow-sm">
    <div class="card-body space-y-4">
      <header class="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div class="space-y-2 flex-1">
          <label class="label label-text text-sm">Step title</label>
          <input
            v-model="step.title"
            type="text"
            class="input input-bordered w-full"
            placeholder="Give this step a clear title"
            @input="emit('dirty')"
          />
          <p class="text-xs text-base-content/60">
            Order #{{ step.order }} · {{ step.blocks.length }} blocks
          </p>
        </div>
        <div class="flex items-center gap-2 self-stretch md:flex-col">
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
          <button
            v-if="totalSteps > 1"
            type="button"
            class="btn btn-ghost btn-xs text-error"
            @click="emit('remove')"
          >
            <Trash2 class="size-4" />
          </button>
          <button type="button" class="btn btn-ghost btn-xs" @click="emit('toggle')">
            <ChevronDown
              class="size-4 transition-transform"
              :class="{ 'rotate-180': step.isExpanded !== false }"
            />
          </button>
        </div>
      </header>

      <section v-if="step.isExpanded !== false" class="space-y-4">
        <div class="space-y-3">
          <BlockEditorRow
            v-for="(block, blockIndex) in step.blocks"
            :key="block.id"
            :block="block"
            :index="blockIndex"
            :total-blocks="step.blocks.length"
            @dirty="emit('dirty')"
            @move="(direction) => emit('move-block', { blockId: block.id, direction })"
            @remove="emit('remove-block', block.id)"
            @change-type="(type) => emit('change-block-type', { blockId: block.id, type })"
          />
        </div>
        <div class="flex flex-wrap gap-2">
          <button
            type="button"
            class="btn btn-outline btn-sm"
            @click="emit('add-block', 'text')"
          >
            <PlusCircle class="size-4" />
            Text block
          </button>
          <button
            type="button"
            class="btn btn-outline btn-sm"
            @click="emit('add-block', 'image')"
          >
            <PlusCircle class="size-4" />
            Image block
          </button>
        </div>
      </section>
      <section v-else class="text-sm text-base-content/60 italic">
        Collapsed · {{ step.blocks.length }} blocks hidden
      </section>
    </div>
  </div>
</template>
