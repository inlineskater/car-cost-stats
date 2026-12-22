import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { uploadPhoto, removePhotos } from '@/lib/storage'
import type { FuelEntryRow, FuelEntryInsert, FuelType } from '@/types'

const KEY = 'fuel_entries'

interface FuelFilters {
  fuelType?: FuelType | 'all'
  month?: string | null   // 'YYYY-MM'
}

export function useFuelEntries(filters?: FuelFilters) {
  return useQuery({
    queryKey: [KEY, filters],
    queryFn: async () => {
      let q = supabase
        .from('fuel_entries')
        .select('*')
        .order('date', { ascending: false })
        .order('created_at', { ascending: false })

      if (filters?.fuelType && filters.fuelType !== 'all') {
        q = q.eq('fuel_type', filters.fuelType)
      }
      if (filters?.month) {
        const [y, m] = filters.month.split('-')
        const start = `${y}-${m}-01`
        const lastDay = new Date(Number(y), Number(m), 0).getDate()
        const end = `${y}-${m}-${String(lastDay).padStart(2, '0')}`
        q = q.gte('date', start).lte('date', end)
      }

      const { data, error } = await q
      if (error) throw error
      return data as FuelEntryRow[]
    },
  })
}

export function useAllFuelEntries() {
  return useQuery({
    queryKey: [KEY, 'all'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('fuel_entries')
        .select('*')
        .order('date', { ascending: false })
        .order('created_at', { ascending: false })
      if (error) throw error
      return data as FuelEntryRow[]
    },
    staleTime: 120_000,
  })
}

interface AddFuelParams {
  entry: FuelEntryInsert
  receiptFile?: File
  odometerFile?: File
}

export function useAddFuelEntry() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ entry, receiptFile, odometerFile }: AddFuelParams) => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Not authenticated')

      let receipt_image_url: string | null = entry.receipt_image_url ?? null
      let odometer_image_url: string | null = entry.odometer_image_url ?? null

      if (receiptFile) receipt_image_url = await uploadPhoto('receipts', user.id, receiptFile)
      if (odometerFile) odometer_image_url = await uploadPhoto('odometers', user.id, odometerFile)

      const { data, error } = await supabase
        .from('fuel_entries')
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        .insert({ ...entry, receipt_image_url, odometer_image_url } as any)
        .select()
        .single()
      if (error) throw error
      return data
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [KEY] })
    },
  })
}

export function useDeleteFuelEntry() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const { data, error } = await supabase
        .from('fuel_entries')
        .delete()
        .eq('id', id)
        .select('receipt_image_url, odometer_image_url')
      if (error) throw error

      // One receipt photo can belong to two entries (LPG + petrol on the same
      // receipt), so only remove photos nothing else points to any more.
      const urls = (data ?? []).flatMap((r) => [r.receipt_image_url, r.odometer_image_url]).filter(Boolean) as string[]
      const unused: string[] = []
      for (const url of new Set(urls)) {
        const { count } = await supabase
          .from('fuel_entries')
          .select('id', { count: 'exact', head: true })
          .or(`receipt_image_url.eq."${url}",odometer_image_url.eq."${url}"`)
        if (count === 0) unused.push(url)
      }
      await removePhotos(unused)
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: [KEY] }),
  })
}
