<script setup lang="ts">
import { tempColor, useUnits } from '~/composables/useUnits'
import type { MonthlyDatum } from '~~/data/city-profiles'

const props = defineProps<{
  view: 'temperature' | 'rainfall'
  temperatureByMonth: MonthlyDatum[]
  rainfallByMonth: MonthlyDatum[]
}>()

const { unitSystem, displayTemperature } = useUnits()

const climateRotation = ref(-22)
const climatePitch = ref(58)
const isDraggingClimate = ref(false)
const activeClimatePointerId = ref<number | null>(null)
const climatePointerX = ref(0)
const climatePointerY = ref(0)

const viewport = { width: 360, height: 360, centerX: 180, centerY: 186, perspective: 520 }
const baseRadius = 108
const labelRadius = 144
const heightScale = 148

const metric = computed(() => {
  if (props.view === 'rainfall') {
    const values = props.rainfallByMonth
    return {
      title: 'Rainfall',
      unit: 'mm',
      values,
      format: (value: number) => `${value}mm`,
      maxValue: Math.max(...values.map((item) => item.value), 1)
    }
  }

  const values = props.temperatureByMonth
  const unit = unitSystem.value === 'imperial' ? '°F' : '°C'
  return {
    title: 'Temperature',
    unit,
    values,
    format: (value: number) => `${displayTemperature(value)}${unit}`,
    maxValue: Math.max(...values.map((item) => item.value), 1)
  }
})

const projectPoint = (x: number, y: number, z: number) => {
  const yaw = (climateRotation.value * Math.PI) / 180
  const pitch = (climatePitch.value * Math.PI) / 180

  const yawX = x * Math.cos(yaw) - y * Math.sin(yaw)
  const yawY = x * Math.sin(yaw) + y * Math.cos(yaw)
  const yawZ = z

  const pitchX = yawX
  const pitchY = yawY * Math.cos(pitch) - yawZ * Math.sin(pitch)
  const pitchZ = yawY * Math.sin(pitch) + yawZ * Math.cos(pitch)

  const scale = viewport.perspective / (viewport.perspective - pitchZ)

  return {
    x: viewport.centerX + pitchX * scale,
    y: viewport.centerY + pitchY * scale,
    depth: pitchZ,
    scale
  }
}

const buildPath = (points: Array<{ x: number; y: number }>, closePath = false) => {
  if (!points.length) return ''
  const commands = points.map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`)
  return closePath ? `${commands.join(' ')} Z` : commands.join(' ')
}

const guideRings = computed(() =>
  [0.25, 0.5, 0.75, 1].map((fraction) => {
    const radius = baseRadius * fraction
    const samples = Array.from({ length: 48 }, (_, index) => {
      const angle = (index / 48) * Math.PI * 2
      return projectPoint(Math.cos(angle) * radius, Math.sin(angle) * radius, 0)
    })

    return {
      label: metric.value.format(Math.round(metric.value.maxValue * fraction)),
      path: buildPath(samples, true)
    }
  })
)

const climatePoints = computed(() => {
  const values = metric.value.values
  const maxValue = Math.max(metric.value.maxValue, 1)

  return values
    .map((datum, index) => {
      const angle = (index / values.length) * Math.PI * 2 - Math.PI / 2
      const planeX = Math.cos(angle) * baseRadius
      const planeY = Math.sin(angle) * baseRadius
      const height = (datum.value / maxValue) * heightScale
      const base = projectPoint(planeX, planeY, 0)
      const top = projectPoint(planeX, planeY, height)
      const label = projectPoint(Math.cos(angle) * labelRadius, Math.sin(angle) * labelRadius, 0)

      return {
        ...datum,
        shortLabel: datum.month.slice(0, 3),
        formattedValue: metric.value.format(datum.value),
        base,
        top,
        label,
        color: props.view === 'temperature'
          ? tempColor(datum.value)
          : `rgb(15 118 110 / ${0.35 + (datum.value / maxValue) * 0.65})`
      }
    })
    .sort((left, right) => left.top.depth - right.top.depth)
})

const basePath = computed(() => {
  const points = climatePoints.value
  return points.length ? buildPath(points.map((point) => point.base), true) : ''
})

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))
const rotateClimate = (direction: number) => {
  climateRotation.value += direction * 18
}

const startSpin = (event: PointerEvent) => {
  activeClimatePointerId.value = event.pointerId
  climatePointerX.value = event.clientX
  climatePointerY.value = event.clientY
  isDraggingClimate.value = true
}

const updateSpin = (event: PointerEvent) => {
  if (!isDraggingClimate.value || activeClimatePointerId.value !== event.pointerId) return
  const deltaX = event.clientX - climatePointerX.value
  const deltaY = event.clientY - climatePointerY.value

  climateRotation.value -= deltaX * 0.22
  climatePitch.value = clamp(climatePitch.value - deltaY * 0.12, 42, 72)
  climatePointerX.value = event.clientX
  climatePointerY.value = event.clientY
}

const endSpin = (event?: PointerEvent) => {
  if (event && activeClimatePointerId.value !== event.pointerId) return
  activeClimatePointerId.value = null
  isDraggingClimate.value = false
}
</script>

<template>
  <div>
    <div class="flex items-center justify-between">
      <div>
        <p class="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">Monthly weather</p>
        <p class="mt-1 text-sm text-slate-600">Months sit around the radial base plane, with each point lifted by its value.</p>
      </div>
      <div class="flex gap-2">
        <button
          type="button"
          class="flex h-8 w-8 items-center justify-center rounded-full bg-white text-slate-500 ring-1 ring-slate-200 transition hover:text-slate-900"
          aria-label="Rotate left"
          @click="rotateClimate(-1)"
        >‹</button>
        <button
          type="button"
          class="flex h-8 w-8 items-center justify-center rounded-full bg-white text-slate-500 ring-1 ring-slate-200 transition hover:text-slate-900"
          aria-label="Rotate right"
          @click="rotateClimate(1)"
        >›</button>
      </div>
    </div>

    <div class="mt-2 flex items-center justify-between text-[11px] font-semibold text-slate-400">
      <span>Drag to rotate the radial 3D graph</span>
      <span>{{ metric.unit }} per point</span>
    </div>

    <div class="mt-4 flex justify-center overflow-hidden rounded-[24px] bg-[linear-gradient(180deg,#f8fafc_0%,#eef2ff_50%,#f8fafc_100%)] px-2 py-6">
      <div
        class="relative h-[23rem] w-full max-w-[46rem] select-none touch-none [perspective:1400px]"
        :class="isDraggingClimate ? 'cursor-grabbing' : 'cursor-grab'"
        @pointerdown="startSpin"
        @pointermove="updateSpin"
        @pointerup="endSpin"
        @pointerleave="endSpin"
        @pointercancel="endSpin"
      >
        <div class="absolute inset-x-16 bottom-8 h-12 rounded-full bg-slate-900/10 blur-3xl" />
        <svg :viewBox="`0 0 ${viewport.width} ${viewport.height}`" class="absolute inset-0 h-full w-full overflow-visible">
          <path
            v-for="ring in guideRings"
            :key="ring.label"
            :d="ring.path"
            fill="none"
            stroke="rgba(148,163,184,0.22)"
            stroke-width="1.5"
          />
          <path :d="basePath" fill="none" stroke="rgba(148,163,184,0.45)" stroke-width="2" stroke-dasharray="4 6" />
          <circle
            v-for="point in climatePoints"
            :key="point.month"
            :cx="point.top.x"
            :cy="point.top.y"
            r="6.5"
            fill="white"
            :stroke="point.color"
            stroke-width="3.5"
          />
          <text
            v-for="point in climatePoints"
            :key="`${point.month}-label`"
            :x="point.label.x"
            :y="point.label.y"
            text-anchor="middle"
            dominant-baseline="middle"
            class="fill-slate-500 text-[10px] font-bold uppercase tracking-wide"
          >
            {{ point.shortLabel }}
          </text>
          <text
            v-for="point in climatePoints"
            :key="`${point.month}-value`"
            :x="point.top.x"
            :y="point.top.y - 14"
            text-anchor="middle"
            dominant-baseline="middle"
            class="fill-slate-700 text-[10px] font-bold"
          >
            {{ point.formattedValue }}
          </text>
        </svg>
      </div>
    </div>
  </div>
</template>
