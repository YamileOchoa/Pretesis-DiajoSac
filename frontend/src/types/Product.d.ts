export interface ProductVariant {
    id: number;
    size: string | null;
    color: string | null;
    sku: string | null;
    price: number | null;
    stock: number;
    is_active: boolean;
}

export interface Product {
    id: number;
    name: string;
    description: string;
    technical_sheet_name: string;
    image_url: string;
    characteristics: string[];
    price?: number | null;
    stock?: number;
    has_variants?: boolean;
    max_units_per_order?: number;
    category: {
        id: number;
        name: string;
    };
    brand: {
        id: number;
        name: string;
    };
    variants?: ProductVariant[];
}
