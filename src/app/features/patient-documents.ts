import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { NgIcon } from '@ng-icons/core';
import { Api, errorMessage } from '../core/api';
import { downloadDocument } from '../core/download';
import { facilityQuery } from '../core/query';
import { SessionStore } from '../core/session';
import { StatusTone } from '../design-system/format';
import {
  documentUploadByteLimit,
  documentUploadLimit,
  type DocumentDetail,
  type DocumentFile,
  type DocumentSummary,
  type DocumentUpload,
} from '../domain/patient-documents';

type Editor = { kind: 'upload' } | { kind: 'withdraw'; record: DocumentSummary };

@Component({
  selector: 'tc-patient-documents',
  imports: [DatePipe, NgIcon, StatusTone],
  templateUrl: './patient-documents.html',
  styles: `
    summary {
      cursor: pointer;
      color: var(--teal);
      font-weight: 650;
    }
    details ul {
      display: grid;
      gap: 5px;
      padding-inline-start: 20px;
    }
    .upload-picker {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px 12px;
    }
    .document-selections {
      list-style: none;
      padding: 0;
      margin: 0;
    }
    .document-selections li {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding-block: 6px;
      border-block-end: 1px solid var(--line);
    }
    .document-selections li span {
      min-inline-size: 0;
      overflow-wrap: anywhere;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PatientDocumentLibrary {
  private readonly api = inject(Api);
  private readonly store = inject(SessionStore);
  private editorIdentity?: { token: string; facility: string };
  protected readonly filter = signal('');
  protected readonly reload = signal(0);
  protected readonly more = signal(10);
  protected readonly busy = signal(false);
  protected readonly status = signal('');
  protected readonly error = signal('');
  protected readonly dialogError = signal('');
  protected readonly editor = signal<Editor | undefined>(undefined);
  protected readonly selections = signal<File[]>([]);
  protected readonly provider = signal('');
  protected readonly viewed = signal<DocumentDetail | undefined>(undefined);
  private readonly scope = computed(() => ({
    token: this.store.session()?.token ?? '',
    facility: this.store.facility()?.id ?? '',
    reload: this.reload(),
  }));
  protected readonly data = facilityQuery(this.scope, ({ token, facility }) =>
    this.api.patientDocuments(token, facility),
  );
  protected readonly records = computed(() => {
    const data = this.data();
    return data.state === 'ready'
      ? data.data.documents.filter((row) => !this.filter() || row.status === this.filter())
      : [];
  });

  constructor() {
    effect(() => {
      const viewed = this.viewed();
      const data = this.data();
      if (
        viewed &&
        (data.state === 'error' ||
          (data.state === 'ready' &&
            !data.data.documents.some(
              (row) =>
                row.id === viewed.id &&
                row.status === 'Available' &&
                row.version === viewed.version,
            )))
      )
        this.viewed.set(undefined);
    });
  }

  protected open(dialog: HTMLDialogElement, editor: Editor) {
    this.editorIdentity = this.scope();
    this.dialogError.set('');
    this.selections.set([]);
    this.provider.set('');
    this.editor.set(editor);
    dialog.showModal();
  }

  protected chooseFiles(input: HTMLInputElement) {
    if (!input.files?.length) return;
    if (input.files.length > documentUploadLimit) {
      input.value = '';
      this.dialogError.set('Choose between one and five TrueCare sample files.');
      return;
    }
    this.selections.set(Array.from(input.files));
    input.value = '';
    this.dialogError.set('');
  }

  protected removeFile(index: number) {
    this.selections.update((files) => files.filter((_, position) => position !== index));
    this.dialogError.set('');
  }

  protected guardCancel(event: Event) {
    if (this.busy()) event.preventDefault();
  }

  protected async save(dialog: HTMLDialogElement) {
    const editor = this.editor();
    if (!editor || this.busy()) return;
    const { token, facility } = this.scope();
    if (facility !== this.editorIdentity?.facility || token !== this.editorIdentity?.token) {
      this.dialogError.set('The active facility or session changed. Open this form again.');
      return;
    }
    this.status.set('');
    this.dialogError.set('');
    this.busy.set(true);
    try {
      if (editor.kind === 'withdraw') {
        await this.api.withdrawDocument(token, facility, 'portal', editor.record);
        this.status.set('Document withdrawn.');
      } else {
        const files = this.selections();
        if (files.length < 1 || files.length > documentUploadLimit) {
          this.dialogError.set('Choose between one and five TrueCare sample files.');
          return;
        }
        if (
          files.some(
            (file) =>
              !file.size || file.size > documentUploadByteLimit || !/\.(pdf|txt)$/i.test(file.name),
          )
        ) {
          this.dialogError.set('Choose TrueCare PDF or TXT samples up to 64 KB each.');
          return;
        }
        const uploads = await Promise.all(
          files.map(async (file): Promise<DocumentUpload> => {
            const bytes = new Uint8Array(await file.arrayBuffer());
            const data = btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(''));
            return { format: /\.pdf$/i.test(file.name) ? 'PDF' : 'TXT', data };
          }),
        );
        const { ids } = await this.api.uploadPatientDocuments(
          token,
          facility,
          uploads,
          this.provider().trim(),
        );
        this.status.set(
          ids.length === 1
            ? 'Sample document uploaded.'
            : `${ids.length} sample documents uploaded.`,
        );
        this.filter.set('');
      }
      dialog.close();
    } catch (error) {
      this.dialogError.set(errorMessage(error));
    } finally {
      this.busy.set(false);
    }
  }

  protected async view(dialog: HTMLDialogElement, record: DocumentSummary) {
    if (this.busy()) return;
    const { token, facility } = this.scope();
    this.error.set('');
    this.busy.set(true);
    try {
      const detail = await this.api.portalDocument(token, facility, record);
      this.viewed.set(detail);
      dialog.showModal();
    } catch (error) {
      this.error.set(errorMessage(error));
    } finally {
      this.busy.set(false);
    }
  }

  protected download(file: DocumentFile) {
    downloadDocument(file);
  }
}
