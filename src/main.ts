import './style.css';
import { UIManager, FileItem } from './ui';
import { Converter } from './converter';
import JSZip from 'jszip';

// Polyfill for saveAs if not installed (we didn't install file-saver, so we'll implement a simple one)
const downloadBlob = (blob: Blob, name: string) => {
    if (blob.size === 0) {
        console.error('Attempted to download empty blob', name);
        alert('Error: Attempted to download empty file.');
        return;
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }, 100);
};

class App {
    private ui: UIManager;
    private converter: Converter;
    private files: Map<string, FileItem> = new Map();

    constructor() {
        this.ui = new UIManager();
        this.converter = new Converter();
        this.init();
    }

    private init() {
        this.ui.onFilesAdded = (files) => this.handleFilesAdded(files);
        this.ui.onConvertAll = () => this.handleConvertAll();
        this.ui.onDownloadAll = () => this.handleDownloadAll();
        this.ui.onClearAll = () => this.handleClearAll();
        this.ui.onRemoveFile = (id) => this.handleRemoveFile(id);
        this.ui.onDownloadFile = (id) => this.handleDownloadFile(id);
    }

    private handleFilesAdded(files: File[]) {
        files.forEach(file => {
            const id = Math.random().toString(36).substring(7);
            const item: FileItem = {
                id,
                file,
                status: 'pending'
            };
            this.files.set(id, item);
            this.ui.addFileItem(item);
        });
    }

    private async handleConvertAll() {
        const settings = this.ui.getSettings();
        const pendingFiles = Array.from(this.files.values()).filter(f => f.status === 'pending' || f.status === 'error');

        for (const item of pendingFiles) {
            this.ui.updateFileStatus(item.id, 'processing');
            try {
                const resultBlob = await this.converter.convert(
                    item.file,
                    settings.format,
                    settings.quality,
                    settings.preserveMetadata
                );
                item.resultBlob = resultBlob;
                item.status = 'done';
                const sizeStr = (resultBlob.size / 1024).toFixed(1) + ' KB';
                this.ui.updateFileStatus(item.id, 'done', `Done (${sizeStr})`);
            } catch (err) {
                console.error(err);
                item.status = 'error';
                item.error = (err as Error).message;
                this.ui.updateFileStatus(item.id, 'error', 'Failed');
            }
        }
    }

    private async handleDownloadAll() {
        const doneFiles = Array.from(this.files.values()).filter(f => f.status === 'done' && f.resultBlob);
        if (doneFiles.length === 0) return;

        if (doneFiles.length === 1) {
            this.handleDownloadFile(doneFiles[0].id);
            return;
        }

        const zip = new JSZip();
        const settings = this.ui.getSettings();
        const ext = this.getExtension(settings.format);

        doneFiles.forEach(item => {
            const name = item.file.name.substring(0, item.file.name.lastIndexOf('.')) + ext;
            zip.file(name, item.resultBlob!);
        });

        const content = await zip.generateAsync({ type: 'blob' });
        downloadBlob(content, 'converted_images.zip');
    }

    private handleClearAll() {
        this.files.clear();
        this.ui.clearList();
    }

    private handleRemoveFile(id: string) {
        this.files.delete(id);
        this.ui.removeFileItem(id);
    }

    private handleDownloadFile(id: string) {
        const item = this.files.get(id);
        if (item && item.resultBlob) {
            const settings = this.ui.getSettings();
            const ext = this.getExtension(settings.format);
            const name = item.file.name.substring(0, item.file.name.lastIndexOf('.')) + ext;
            downloadBlob(item.resultBlob, name);
        }
    }

    private getExtension(mimeType: string): string {
        switch (mimeType) {
            case 'image/jpeg': return '.jpg';
            case 'image/png': return '.png';
            case 'image/heic': return '.heic';
            case 'image/gif': return '.gif';
            case 'image/bmp': return '.bmp';
            default: return '.bin';
        }
    }
}

new App();
