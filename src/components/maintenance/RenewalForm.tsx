import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import Input from '@/components/ui/Input'
import Select from '@/components/ui/Select'
import Button from '@/components/ui/Button'
import { RENEWAL_PRESETS } from '@/lib/maintenance'

const OTHER = '__other__'

const schema = z.object({
  preset: z.string().min(1, 'Required'),
  custom_category: z.string().optional(),
  valid_until: z.string().min(1, 'Required'),
  // an empty field must stay empty: z.coerce would turn '' into 0
  cost: z.preprocess(
    (v) => (v === '' || v == null || (typeof v === 'number' && Number.isNaN(v)) ? undefined : v),
    z.coerce.number().nonnegative('Must be 0 or more').optional(),
  ),
  notes: z.string().optional(),
}).refine((d) => d.preset !== OTHER || (d.custom_category && d.custom_category.trim().length > 0), {
  message: 'Enter a name',
  path: ['custom_category'],
})

export type RenewalFormData = z.infer<typeof schema>

export interface RenewalSubmit {
  category: string
  valid_until: string
  cost: number | null
  notes: string | null
}

const PRESET_OPTIONS = [
  ...RENEWAL_PRESETS.map((p) => ({ value: p.value, label: p.label })),
  { value: OTHER, label: 'Other…' },
]

interface RenewalFormProps {
  onSubmit: (data: RenewalSubmit) => void
  submitting?: boolean
}

export default function RenewalForm({ onSubmit, submitting }: RenewalFormProps) {
  const { register, handleSubmit, watch, formState: { errors } } = useForm<RenewalFormData>({
    resolver: zodResolver(schema),
    defaultValues: { preset: RENEWAL_PRESETS[0].value },
  })

  const preset = watch('preset')

  function submit(d: RenewalFormData) {
    const category = d.preset === OTHER
      ? d.custom_category!.trim().toLowerCase().replace(/\s+/g, '_')
      : d.preset
    onSubmit({
      category,
      valid_until: d.valid_until,
      cost: d.cost != null && !Number.isNaN(d.cost) ? d.cost : null,
      notes: d.notes?.trim() || null,
    })
  }

  return (
    <form onSubmit={handleSubmit(submit)} className="space-y-4">
      <Select
        label="Type"
        options={PRESET_OPTIONS}
        {...register('preset')}
        error={errors.preset?.message}
      />
      {preset === OTHER && (
        <Input label="Name" placeholder="e.g. Parking permit" {...register('custom_category')} error={errors.custom_category?.message} />
      )}
      <Input label="Valid until" type="date" {...register('valid_until')} error={errors.valid_until?.message} />
      <Input label="Cost (optional)" type="number" step="0.01" placeholder="0.00" {...register('cost')} error={errors.cost?.message} />
      <div>
        <label className="block text-xs text-ink-muted mb-1">Notes (optional)</label>
        <textarea
          {...register('notes')}
          rows={2}
          className="w-full bg-white border border-line rounded-md px-3 py-2 text-ink placeholder-ink-faint focus:outline-none focus:ring-2 focus:ring-accent/30 resize-none"
          placeholder="Any notes…"
        />
      </div>
      <Button type="submit" size="lg" className="w-full" disabled={submitting}>
        {submitting ? 'Saving…' : 'Save renewal'}
      </Button>
    </form>
  )
}
