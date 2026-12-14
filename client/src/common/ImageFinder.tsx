import { getPlaceholderImage } from "./BrandingProvider";

/**
 * Makes the url for a file uploaded through FileUploadButton (stored in the database)
 * @param image the id of the uploaded file, usually stored in the db as imageUrl. Full urls pass through unchanged
 * @returns the entire url for the requested file, or the placeholder image if there is none
 */
export function makeCDNLink(image: string|undefined|null){
    if (!image || image === "") {
        return getPlaceholderImage();
    }
    if (/^(https?:)?\/\//.test(image) || image.startsWith("/")) {
        return image;
    }
    return import.meta.env.VITE_ORIGIN + "/api/uploads/" + image;
}

/**
 * Site-relative link to an uploaded file, for content (like trainings) that stores a link rather than an id
 */
export function uploadedFileLink(id: string){
    return "/api/uploads/" + id;
}
