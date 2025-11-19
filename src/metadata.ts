import piexif from 'piexifjs';

export class MetadataManager {
    static async extractExif(file: File): Promise<string | null> {
        if (file.type === 'image/jpeg') {
            return new Promise((resolve) => {
                const reader = new FileReader();
                reader.onload = (e) => {
                    try {
                        const result = e.target?.result as string;
                        const exifObj = piexif.load(result);
                        const exifStr = piexif.dump(exifObj);
                        resolve(exifStr);
                    } catch (err) {
                        console.warn('Failed to extract Exif from JPEG', err);
                        resolve(null);
                    }
                };
                reader.readAsDataURL(file);
            });
        }
        // For HEIC, extraction in browser is hard without heavy libraries.
        // We might skip HEIC source metadata for now or use a specific parser if needed.
        // heic2any might lose metadata.
        return null;
    }

    static async insertExif(blob: Blob, exifStr: string): Promise<Blob> {
        if (blob.type === 'image/jpeg') {
            return new Promise((resolve) => {
                const reader = new FileReader();
                reader.onload = (e) => {
                    try {
                        const result = e.target?.result as string;
                        const newJpeg = piexif.insert(exifStr, result);
                        // Convert base64 back to Blob
                        const byteString = atob(newJpeg.split(',')[1]);
                        const ab = new ArrayBuffer(byteString.length);
                        const ia = new Uint8Array(ab);
                        for (let i = 0; i < byteString.length; i++) {
                            ia[i] = byteString.charCodeAt(i);
                        }
                        resolve(new Blob([ab], { type: 'image/jpeg' }));
                    } catch (err) {
                        console.warn('Failed to insert Exif into JPEG', err);
                        resolve(blob);
                    }
                };
                reader.readAsDataURL(blob);
            });
        }
        // For HEIC, libheif encoding might support metadata if passed correctly.
        return blob;
    }
}
