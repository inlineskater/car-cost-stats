import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { uploadPhoto, removePhotos } from '@/lib/storage'
import type { OtherCostRow, OtherCostInsert } from '@/types'

const KEY = 'other_costs'

export function useOtherCosts(month?: string | null) {
  return useQuery({
    queryKey: [KEY, month],
    queryFn: async () => {
      let q = supabase
        .from('other_costs')
        .select('*')
        .order('date', { ascending: false })

      if (month) {
        const [y, m] = month.split('-')
        const start = `${y}-${m}-01`
        const lastDay = new Date(Number(y), Number(m), 0).getDate()
        const end = `${y}-${m}-${String(lastDay).padStart(2, '0')}`
        q = q.gte('date', start).lte('date', end)
      }

      const { data, error } = await q
      if (error) throw error
      return data as OtherCostRow[]
    },
  })
}

export function useAllOtherCosts() {
  return useQuery({
    queryKey: [KEY, 'all'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('other_costs')
        .select('*')
        .order('date', { ascending: false })
      if (error) throw error
      return data as OtherCostRow[]
    },
    staleTime: 120_000,
  })
}

interface AddCostParams {
  cost: OtherCostInsert
  attachmentFile?: File
}

export function useAddOtherCost() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ cost, attachmentFile }: AddCostParams) => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Not authenticated')

      const attachment_url = attachmentFile ? await uploadPhoto('attachments', user.id, attachmentFile) : null

      const { data, error } = await supabase
        .from('other_costs')
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        .insert({ ...cost, attachment_url } as any)
        .select()
        .single()
      if (error) throw error
      return data
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: [KEY] }),
  })
}

export function useDeleteOtherCost() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const { data, error } = await supabase.from('other_costs').delete().eq('id', id).select('attachment_url')
      if (error) throw error
      await removePhotos((data ?? []).map((r) => r.attachment_url))
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: [KEY] }),
  })
}
