import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Api, errorMessage } from '../core/api';
import { SessionStore } from '../core/session';
import {
  familyRelationshipTypes,
  type FamilyCode,
  type FamilyRelationshipType,
} from '../domain/family-access';

@Component({
  selector: 'tc-family-link',
  imports: [DatePipe, ReactiveFormsModule],
  templateUrl: './family-link.html',
  styles: ':host { display: block; margin-block: 12px; }',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FamilyLink {
  private readonly api = inject(Api);
  private readonly store = inject(SessionStore);
  private readonly forms = inject(NonNullableFormBuilder);
  private readonly linkTrigger = viewChild<ElementRef<HTMLButtonElement>>('linkTrigger');
  private readonly scope = computed(() => ({
    token: this.store.session()?.token ?? '',
    facility: this.store.facility()?.id ?? '',
  }));
  protected readonly types = familyRelationshipTypes;
  protected readonly form = this.forms.group({
    code: ['', Validators.required],
    relationshipType: this.forms.control<FamilyRelationshipType | ''>('', Validators.required),
  });
  protected readonly linking = signal(false);
  protected readonly busy = signal(false);
  protected readonly issued = signal<FamilyCode | undefined>(undefined);
  protected readonly error = signal('');
  protected readonly notice = signal('');

  constructor() {
    effect(() => {
      this.scope();
      this.form.reset();
      this.issued.set(undefined);
      this.error.set('');
      this.notice.set('');
      this.linking.set(false);
    });
    effect((cleanup) => {
      const code = this.issued();
      if (!code) return;
      const timer = setTimeout(
        () => this.issued.set(undefined),
        Math.max(0, code.expiresAt - Date.now()),
      );
      cleanup(() => clearTimeout(timer));
    });
  }

  protected async issue() {
    if (this.busy()) return;
    const scope = this.scope();
    this.busy.set(true);
    this.error.set('');
    this.notice.set('');
    try {
      const result = await this.api.issueFamilyCode(scope.token, scope.facility);
      if (scope === this.scope()) this.issued.set(result);
    } catch (error) {
      if (scope === this.scope()) this.error.set(errorMessage(error));
    } finally {
      this.busy.set(false);
    }
  }

  protected async link() {
    const { code, relationshipType } = this.form.getRawValue();
    if (this.busy() || this.form.invalid || !relationshipType) return;
    const scope = this.scope();
    this.busy.set(true);
    this.error.set('');
    this.notice.set('');
    try {
      await this.api.linkFamilyProfile(scope.token, scope.facility, code, relationshipType);
      if (scope === this.scope()) {
        this.form.reset();
        this.linking.set(false);
        this.notice.set('Family profile linked. Choose Grant access to share care.');
        this.linkTrigger()?.nativeElement.focus();
      }
    } catch (error) {
      if (scope === this.scope()) this.error.set(errorMessage(error));
    } finally {
      this.busy.set(false);
    }
  }

  protected async copy(field: HTMLInputElement) {
    const receipt = this.issued();
    if (!receipt) return;
    try {
      await navigator.clipboard.writeText(receipt.code);
      this.notice.set('Matching code copied.');
    } catch {
      field.focus();
      field.select();
      this.notice.set('Copy the selected matching code.');
    }
  }
}
