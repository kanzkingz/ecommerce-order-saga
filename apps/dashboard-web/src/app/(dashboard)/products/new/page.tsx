import { ProductForm } from '@/components/product-form'
import { PageHeader } from '@/components/ui'

export default function NewProductPage() {
  return (
    <div className="space-y-6">
      <PageHeader title="New product" />
      <ProductForm />
    </div>
  )
}
