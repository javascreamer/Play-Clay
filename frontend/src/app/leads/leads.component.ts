import { Component, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { LeadView } from '../core/models';
import { PlayclayApiService } from '../core/playclay-api.service';
import { environment } from '../../environments/environment';

@Component({
  selector: 'app-leads',
  templateUrl: './leads.component.html',
  standalone: false,
})
export class LeadsComponent {
  private readonly destroyRef = inject(DestroyRef);
  leads: LeadView[] = [];
  total: number | null = null;
  page = 0;
  nameQuery = '';
  companyQuery = '';
  loading = true;
  errorMessage = '';
  readonly pageSize = environment.pageSize;

  constructor(
    private readonly api: PlayclayApiService,
    private readonly router: Router,
  ) {
    this.fetch(0);
  }

  get filteredLeads(): LeadView[] {
    const name = this.nameQuery.trim().toLowerCase();
    const company = this.companyQuery.trim().toLowerCase();
    return this.leads.filter((lead) => {
      const nameMatches = !name || lead.name.toLowerCase().includes(name);
      const companyMatches = !company || lead.company.toLowerCase().includes(company);
      return nameMatches && companyMatches;
    });
  }

  get pageCount(): number {
    if (this.total == null) {
      return Math.max(1, this.page + 1);
    }
    return Math.max(1, Math.ceil(this.total / this.pageSize));
  }

  get visiblePages(): number[] {
    const start = Math.max(0, Math.min(this.page - 1, this.pageCount - 3));
    const end = Math.min(this.pageCount, start + 3);
    return Array.from({ length: end - start }, (_, index) => start + index);
  }

  open(lead: LeadView): void {
    void this.router.navigate(['/leads', lead.id]);
  }

  goTo(page: number): void {
    if (page < 0 || page >= this.pageCount || page === this.page || this.loading) {
      return;
    }
    this.page = page;
    this.fetch(page * this.pageSize);
  }

  onName(event: Event): void {
    this.nameQuery = (event.target as HTMLInputElement).value;
  }

  onCompany(event: Event): void {
    this.companyQuery = (event.target as HTMLInputElement).value;
  }

  statusTone(status: string): string {
    const value = status.trim().toLowerCase();
    if (value.includes('work')) {
      return 'working';
    }
    if (value.includes('not')) {
      return 'muted';
    }
    if (value.includes('convert')) {
      return 'converted';
    }
    if (value.includes('open')) {
      return 'open';
    }
    return 'new';
  }

  private fetch(offset: number): void {
    this.loading = true;
    this.errorMessage = '';
    this.api.getLeads(offset).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (page) => {
        this.leads = page.leads;
        this.total = page.total;
        this.loading = false;
      },
      error: () => {
        this.loading = false;
        this.errorMessage = 'Leads could not be loaded.';
      },
    });
  }
}
