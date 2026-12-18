import type { ProductDto } from '@shop/shared'
import { notFound } from 'next/navigation'

import { ProductForm } from '@/components/product-form'
import { PageHeader } from '@/components/ui'
import { ApiError, api } from '@/lib/api'

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  let product: ProductDto
  try {
    product = await api<ProductDto>(`/products/${id}`)
  } catch (e) {
    if (e instanceof ApiError && (e.status === 404 || e.status === 400)) notFound()
    throw e
  }
  return (
    <div className="space-y-6">
      <PageHeader title="Edit product" subtitle={product.name} />
      <ProductForm product={product} />
    </div>
  )
}
