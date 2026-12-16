import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { LeadAnalysisComponent } from './analysis/lead-analysis.component';
import { AuthGuard } from './core/auth.guard';
import { LeadDetailComponent } from './lead-detail/lead-detail.component';
import { LeadsComponent } from './leads/leads.component';
import { SignInComponent } from './sign-in/sign-in.component';

const routes: Routes = [
  { path: 'sign-in', component: SignInComponent },
  { path: 'leads', component: LeadsComponent, canActivate: [AuthGuard] },
  { path: 'leads/:id/analysis', component: LeadAnalysisComponent, canActivate: [AuthGuard] },
  { path: 'leads/:id', component: LeadDetailComponent, canActivate: [AuthGuard] },
  { path: '', pathMatch: 'full', redirectTo: 'leads' },
  { path: '**', redirectTo: 'leads' },
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule],
})
export class AppRoutingModule { }
