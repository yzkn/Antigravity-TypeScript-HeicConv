export interface FileItem {
    id: string;
    file: File;
    status: 'pending' | 'processing' | 'done' | 'error';
    resultBlob?: Blob;
    resultUrl?: string;
    error?: string;
}

export class UIManager {
    private dropZone: HTMLElement;
    private fileInput: HTMLInputElement;
    private fileList: HTMLElement;
    private convertBtn: HTMLButtonElement;
    private downloadBtn: HTMLButtonElement;
    private clearBtn: HTMLButtonElement;
    private qualitySlider: HTMLInputElement;
    private qualityValue: HTMLElement;

    public onFilesAdded: (files: File[]) => void = () => { };
    public onConvertAll: () => void = () => { };
    public onDownloadAll: () => void = () => { };
    public onClearAll: () => void = () => { };
    public onRemoveFile: (id: string) => void = () => { };
    public onDownloadFile: (id: string) => void = () => { };

    constructor() {
        this.dropZone = document.getElementById('drop-zone')!;
        this.fileInput = document.getElementById('file-input') as HTMLInputElement;
        this.fileList = document.getElementById('file-list')!;
        this.convertBtn = document.getElementById('convert-all-btn') as HTMLButtonElement;
        this.downloadBtn = document.getElementById('download-all-btn') as HTMLButtonElement;
        this.clearBtn = document.getElementById('clear-all-btn') as HTMLButtonElement;
        this.qualitySlider = document.getElementById('quality-slider') as HTMLInputElement;
        this.qualityValue = document.getElementById('quality-value')!;

        this.initListeners();
    }

    private initListeners() {
        // Drag & Drop
        this.dropZone.addEventListener('dragover', (e) => {
            e.preventDefault();
            this.dropZone.classList.add('drag-over');
        });

        this.dropZone.addEventListener('dragleave', () => {
            this.dropZone.classList.remove('drag-over');
        });

        this.dropZone.addEventListener('drop', (e) => {
            e.preventDefault();
            this.dropZone.classList.remove('drag-over');
            if (e.dataTransfer?.files) {
                this.onFilesAdded(Array.from(e.dataTransfer.files));
            }
        });

        this.dropZone.addEventListener('click', () => {
            this.fileInput.click();
        });

        this.fileInput.addEventListener('change', () => {
            if (this.fileInput.files) {
                this.onFilesAdded(Array.from(this.fileInput.files));
                this.fileInput.value = ''; // Reset
            }
        });

        // Quality Slider
        this.qualitySlider.addEventListener('input', () => {
            this.qualityValue.textContent = this.qualitySlider.value;
        });

        // Buttons
        this.convertBtn.addEventListener('click', () => this.onConvertAll());
        this.downloadBtn.addEventListener('click', () => this.onDownloadAll());
        this.clearBtn.addEventListener('click', () => this.onClearAll());
    }

    public getSettings() {
        const formatSelect = document.getElementById('format-select') as HTMLSelectElement;
        const metadataCheck = document.getElementById('metadata-check') as HTMLInputElement;

        return {
            format: formatSelect.value,
            quality: parseInt(this.qualitySlider.value) / 100,
            preserveMetadata: metadataCheck.checked
        };
    }

    public addFileItem(item: FileItem) {
        const div = document.createElement('div');
        div.className = 'file-item';
        div.id = `file-${item.id}`;
        div.innerHTML = `
      <div class="file-preview"></div>
      <div class="file-info">
        <div class="file-name" title="${item.file.name}">${item.file.name}</div>
        <div class="file-meta">${this.formatSize(item.file.size)}</div>
        <div class="file-status status-${item.status}">Pending</div>
      </div>
      <div class="file-actions">
        <button class="icon-btn remove-btn" title="Remove">✕</button>
      </div>
    `;

        // Preview (if possible)
        if (item.file.type.startsWith('image/') && !item.file.type.includes('heic')) {
            const img = document.createElement('img');
            img.src = URL.createObjectURL(item.file);
            img.className = 'file-preview';
            div.replaceChild(img, div.querySelector('.file-preview')!);
        }

        div.querySelector('.remove-btn')!.addEventListener('click', () => {
            this.onRemoveFile(item.id);
        });

        this.fileList.appendChild(div);
        this.updateButtonsState(true);
    }

    public updateFileStatus(id: string, status: FileItem['status'], message?: string) {
        const el = document.getElementById(`file-${id}`);
        if (!el) return;

        const statusEl = el.querySelector('.file-status')!;
        statusEl.className = `file-status status-${status}`;
        statusEl.textContent = message || status.charAt(0).toUpperCase() + status.slice(1);

        if (status === 'done') {
            const actions = el.querySelector('.file-actions')!;
            if (!actions.querySelector('.download-btn')) {
                const btn = document.createElement('button');
                btn.className = 'icon-btn download-btn';
                btn.innerHTML = '⬇';
                btn.title = 'Download';
                btn.onclick = () => this.onDownloadFile(id);
                actions.insertBefore(btn, actions.firstChild);
            }
            this.downloadBtn.disabled = false;
        }
    }

    public clearList() {
        this.fileList.innerHTML = '';
        this.updateButtonsState(false);
    }

    public removeFileItem(id: string) {
        const el = document.getElementById(`file-${id}`);
        if (el) el.remove();
        this.updateButtonsState(this.fileList.children.length > 0);
    }

    private updateButtonsState(hasFiles: boolean) {
        this.convertBtn.disabled = !hasFiles;
        // Download btn is enabled only if there are done files, handled in updateFileStatus
        if (!hasFiles) this.downloadBtn.disabled = true;
    }

    private formatSize(bytes: number): string {
        if (bytes === 0) return '0 B';
        const k = 1024;
        const sizes = ['B', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
    }
}
