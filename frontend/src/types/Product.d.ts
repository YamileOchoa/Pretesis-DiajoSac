export interface Product {
    id: number;
    name: string;
    description: string;
    technical_sheet_name: string;
    image_url: string;
    characteristics: string[];
    category: {
        id: number;
        name: string;
    };
    brand: {
        id: number;
        name: string;
    };
}
