import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { QuillModule } from 'ngx-quill';
import { HttpClient, HttpParams } from '@angular/common/http';
import { NotificationService } from '../services/notification.service';
import { Router, ActivatedRoute } from '@angular/router';
import {
  Ranking,
  Thematologia,
  User,
  Section,
  SectionThematologia,
  Employee,
  EmployeeGroup,
  CalendarEvent,
} from '../interfaces/models';
import { PresentationComponent } from '../presentation/presentation.component';
import { AuthService } from '../services/auth.service';
import { CalendarService } from '../services/calendar.service';
import { NewsComponent } from '../news/news.component';
import { AdminManualComponent } from '../admin-manual/admin-manual.component';

@Component({
  selector: 'app-mainpage',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    QuillModule,
    PresentationComponent,
    NewsComponent,
    AdminManualComponent,
  ],
  templateUrl: './mainpage.component.html',
  styleUrl: './mainpage.component.css',
})
export class MainpageComponent {
  user: User | null = null;
  isAdmin = false;
  activeSection = 'theory';
  activeSettingsTab: 'sections' | 'users' = 'sections';
  sections: Section[] = [];
  sectionLinks: SectionThematologia[] = [];
  sectionTitle = '';
  editingSectionId: number | null = null;
  newThematologiaSectionId: number | null = null;
  sectionSaving = false;
  sectionError = '';
  thematologiaTitle = '';
  editingThematologiaId: number | null = null;
  editingThematologiaTitle = '';
  editingFromDate = '';
  editingToDate = '';
  thematologies: Thematologia[] = [];
  openedPreviewThematologiaId: number | null = null;
  previewTheories: any[] = [];
  topics: any[] = [];
  TitleSearchText = '';
  previewLoading = false;
  quillModules = {
    toolbar: [
      ['bold', 'italic', 'underline', 'strike'],
      [{ header: [1, 2, 3, false] }],
      [{ list: 'ordered' }, { list: 'bullet' }],
      [{ align: [] }],
      [{ color: [] }, { background: [] }],
      ['link'],
      ['clean'],
    ],
  };
  selectedQuizThematologiaId = 0;
  selectedRankingThematologiaId = 0;
  rankings: Ranking[] = [];
  rankingLoading = false;
  rankingSearch = '';
  rankingDate = '';
  showOnlyBestPerUser = false;
  selectedRankingDifficulty: number | null = null;
  showPointsPopover = false;
  readonly calendarYear = new Date().getFullYear();
  calendarMonth = new Date().getMonth();
  selectedCalendarDate: Date | null = null;
  calendarEvents: CalendarEvent[] = [];
  calendarLoading = false;
  showCalendarEventModal = false;
  calendarEventTitle = '';
  calendarEventDate = '';
  calendarEventDescription = '';
  calendarEventStartTime = '';
  calendarEventEndTime = '';
  calendarError = '';
  calendarSaving = false;
  deletingCalendarEventId: number | null = null;
  readonly calendarWeekDays = ['Δευ', 'Τρι', 'Τετ', 'Πεμ', 'Παρ', 'Σαβ', 'Κυρ'];
  readonly calendarMonthNames = [
    'Ιανουάριος',
    'Φεβρουάριος',
    'Μάρτιος',
    'Απρίλιος',
    'Μάιος',
    'Ιούνιος',
    'Ιούλιος',
    'Αύγουστος',
    'Σεπτέμβριος',
    'Οκτώβριος',
    'Νοέμβριος',
    'Δεκέμβριος',
  ];
  users: User[] = [];
  showUserDetailsPopup = false;
  selectedUserId: number | null = null;
  userSearchText = '';
  newPin = '';
  confirmPin = '';
  showAddUser = false;
  newUserEmail = '';
  employees: Employee[] = [];
  employeeGroups: EmployeeGroup[] = [];
  directoryLoaded = false;
  directoryLoading = false;
  directoryError = '';
  settingsFilters = {
    search: '',
    descr: '',
    subpart: '',
    store: '',
    status: '',
  };
  messageFilters = { search: '', descr: '', subpart: '', store: '' };
  settingsResults: Employee[] = [];
  messageResults: Employee[] = [];
  settingsSearched = false;
  messageSearched = false;
  settingsPage = 1;
  messagePage = 1;
  readonly employeePageSize = 25;
  selectedEmployeeIds = new Set<number>();
  selectedEmployee: Employee | null = null;
  employeeMessage = '';
  employeeSubject = '';

  constructor(
    private route: ActivatedRoute,
    private http: HttpClient,
    private notificationService: NotificationService,
    private router: Router,
    private authService: AuthService,
    private calendarService: CalendarService,
  ) { }

  ngOnInit(): void {
    const data = localStorage.getItem('currentUser');
    if (data) {
      this.user = JSON.parse(data) as User;
      this.isAdmin = this.user.RoleId === 99;
      this.activeSection = this.isAdmin ? 'theory' : 'presentation';
      if (this.isAdmin) {
        this.loadUsers();
      }
    }
    this.loadThematologies();
    this.loadSections();
    this.route.queryParams.subscribe((params) => {
      if (params['section'] === 'news') {
        this.activeSection = 'news';
      }
      if (params['section'] === 'ranking') {
        this.activeSection = 'ranking';
        this.selectedRankingThematologiaId = Number(params['thematologiaId']);
        this.loadRanking();
      }
    });
  }

  logout(): void {
    this.authService.logout();
  }

  setSection(section: string) {
    if (section === 'admin-manual' && !this.isAdmin) {
      return;
    }

    if (this.isAdmin && (section === 'settings' || section === 'employee-info'))
      this.loadEmployeeDirectory();

    this.activeSection = section;

    if (section === 'news') {
      this.router.navigate(['/mainpage'], {
        queryParams: { section: 'news' },
      });
    }

    if (section === 'ranking') {
      this.loadRanking();
    }

    if (section === 'calendar') {
      this.loadCalendarEvents();
    }
  }

  getStoreName(storeId: number | undefined): string {
    switch (storeId) {
      case 1:
        return 'Κατάστημα';
      case 2:
        return 'Κεντρικά Γραφεία';
      case 3:
        return 'Logistics';
      default:
        return 'Άγνωστο κατάστημα';
    }
  }

  loadEmployeeDirectory(): void {
    if (!this.isAdmin || this.directoryLoaded || this.directoryLoading) {
      return;
    }

    this.directoryLoading = true;
    this.directoryError = '';

    const headers = {
      Authorization: `Bearer ${localStorage.getItem('token') || ''}`,
    };

    this.http.get<Employee[]>('api/Auth/GetEmployees', { headers }).subscribe({
      next: (employees) => {
        this.http
          .get<EmployeeGroup[]>('api/Auth/GetEmployeeGroups', { headers })
          .subscribe({
            next: (groups) => {
              this.employees = employees;
              this.employeeGroups = groups;
              this.directoryLoaded = true;
              this.directoryLoading = false;
            },
            error: () => {
              this.directoryLoading = false;
              this.directoryError = 'Αδυναμία φόρτωσης εργαζομένων.';
            },
          });
      },
      error: () => {
        this.directoryLoading = false;
        this.directoryError = 'Αδυναμία φόρτωσης εργαζομένων.';
      },
    });
  }

  get employeePositions(): string[] {
    return [...new Set(this.employeeGroups.map((g) => g.Descr))].sort((a, b) =>
      a.localeCompare(b, 'el'),
    );
  }

  get employeeDepartments(): string[] {
    return [...new Set(this.employeeGroups.map((g) => g.Subpart))].sort();
  }

  get employeeStores(): number[] {
    return [
      ...new Set(
        this.employees
          .map((e) => e.StoreId)
          .filter((x): x is number => x != null),
      ),
    ].sort((a, b) => a - b);
  }

  employeeAccount(e: Employee): User | null {
    const email = (e.Email || '').trim().toLowerCase();
    if (!email) return null;
    const matches = this.users.filter(
      (u) => u.Email.trim().toLowerCase() === email,
    );
    return matches.length === 1 ? matches[0] : null;
  }

  private normalizeEmployeeText(value: string): string {
    return value
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/ς/g, 'σ');
  }

  private matchesEmployee(
    e: Employee,
    f: {
      search: string;
      descr: string;
      subpart: string;
      store: string;
    },
  ): boolean {
    const text = this.normalizeEmployeeText(
      `${e.Surname || ''} ${e.Name || ''} ${e.Name || ''} ${e.Surname || ''} ${e.Email || ''} ${e.Subpart || ''} ${e.Descr || ''}`,
    );
    return (
      this.normalizeEmployeeText(f.search)
        .split(/\s+/)
        .every((word) => text.includes(word)) &&
      (!f.descr || e.Descr === f.descr) &&
      (!f.subpart || e.Subpart === f.subpart) &&
      (!f.store || String(e.StoreId) === f.store)
    );
  }

  clearSettingsEmployeeFilters(): void {
    this.settingsFilters = {
      search: '',
      descr: '',
      subpart: '',
      store: '',
      status: '',
    };
    this.settingsResults = [];
    this.settingsSearched = false;
    this.settingsPage = 1;
    this.selectedEmployee = null;
    this.selectedUserId = null;
    this.userSearchText = '';
    this.newPin = '';
    this.confirmPin = '';
  }
  sendEmployeeNotification(): void {
    const employeeIds = [...this.selectedEmployeeIds];

    if (!employeeIds.length) {
      this.notificationService.warning('Επίλεξε εργαζομένους.');
      return;
    }

    if (!this.employeeSubject.trim() || !this.employeeMessage.trim()) {
      this.notificationService.warning('Συμπλήρωσε θέμα και μήνυμα.');
      return;
    }

    const confirmed = confirm(
      `Θέλεις να στείλεις την ενημέρωση σε ${employeeIds.length} εργαζομένους;`,
    );

    if (!confirmed) {
      return;
    }

    this.http
      .post<any>('api/Service/SendEmployeeNotification', {
        EmployeeIds: employeeIds,
        Subject: this.employeeSubject.trim(),
        Message: this.employeeMessage.trim(),
      })
      .subscribe({
        next: (res) => {
          if (res.Sent > 0) {
            this.notificationService.success(res.Message);
          } else {
            this.notificationService.warning(res.Message);
          }

          if (res.Failed > 0 || res.Skipped > 0) {
            this.notificationService.warning(res.Message);
          }

          if (res.Sent > 0 && res.Failed === 0 && res.Skipped === 0) {
            this.employeeSubject = '';
            this.employeeMessage = '';
            this.selectedEmployeeIds.clear();
          }
        },
        error: () => {
          this.notificationService.error(
            'Παρουσιάστηκε σφάλμα κατά την αποστολή.',
          );
        },
      });
  }

  searchEmployees(all = false): void {
    if (!this.directoryLoaded) return;
    if (all)
      this.settingsFilters = {
        search: '',
        descr: '',
        subpart: '',
        store: '',
        status: '',
      };
    const f = this.settingsFilters;
    this.settingsResults = this.employees.filter((e) => {
      if (!this.matchesEmployee(e, f)) return false;
      const u = this.employeeAccount(e);
      return (
        !f.status ||
        (f.status === 'none'
          ? !u
          : !!u && u.IsActive === (f.status === 'active'))
      );
    });
    this.settingsSearched = true;
    this.settingsPage = 1;
    this.selectedEmployee = null;
    this.selectedUserId = null;
  }

  selectDirectoryEmployee(e: Employee): void {
    this.selectedEmployee = e;
    const u = this.employeeAccount(e);
    this.selectedUserId = u?.Id ?? null;
    this.newPin = '';
    this.confirmPin = '';
  }

  clearMessageEmployeeFilters(): void {
    this.messageFilters = { search: '', descr: '', subpart: '', store: '' };
    this.messageResults = [];
    this.messageSearched = false;
    this.messagePage = 1;
    this.selectedEmployeeIds.clear();
  }

  searchMessageEmployees(all = false): void {
    if (!this.directoryLoaded) return;
    if (all)
      this.messageFilters = { search: '', descr: '', subpart: '', store: '' };
    this.messageResults = this.employees.filter((e) =>
      this.matchesEmployee(e, this.messageFilters),
    );
    this.selectedEmployeeIds = new Set(
      this.messageResults
        .filter((e) => !!e.Email?.trim())
        .map((e) => e.EmployeeId),
    );
    this.messageSearched = true;
    this.messagePage = 1;
  }

  toggleMessageEmployee(e: Employee, checked: boolean): void {
    if (!e.Email?.trim()) return;
    if (checked) this.selectedEmployeeIds.add(e.EmployeeId);
    else this.selectedEmployeeIds.delete(e.EmployeeId);
  }

  selectAllMessageEmployees(checked: boolean): void {
    this.selectedEmployeeIds = new Set(
      checked
        ? this.messageResults
          .filter((e) => !!e.Email?.trim())
          .map((e) => e.EmployeeId)
        : [],
    );
  }

  get settingsPageCount(): number {
    return Math.max(
      1,
      Math.ceil(this.settingsResults.length / this.employeePageSize),
    );
  }

  get messagePageCount(): number {
    return Math.max(
      1,
      Math.ceil(this.messageResults.length / this.employeePageSize),
    );
  }

  get visibleSettingsEmployees(): Employee[] {
    return this.settingsResults.slice(
      (this.settingsPage - 1) * this.employeePageSize,
      this.settingsPage * this.employeePageSize,
    );
  }

  get visibleMessageEmployees(): Employee[] {
    return this.messageResults.slice(
      (this.messagePage - 1) * this.employeePageSize,
      this.messagePage * this.employeePageSize,
    );
  }

  get topicGroups(): {
    title: string;
    topics: any[];
  }[] {
    const groups = this.sections.map((s) => ({
      title: s.Title,
      topics: this.filteredTopics.filter(
        (t) => this.getTopicSection(t.id) === s.SectionId,
      ),
    }));
    groups.push({
      title: 'Χωρίς ενότητα',
      topics: this.filteredTopics.filter(
        (t) =>
          !this.sections.some(
            (s) => s.SectionId === this.getTopicSection(t.id),
          ),
      ),
    });
    return groups.filter(
      (g, i) =>
        g.topics.length > 0 ||
        (!this.TitleSearchText.trim() && i < this.sections.length),
    );
  }

  getTopicSection(id: number): number | null {
    return (
      this.sectionLinks.find((x) => x.ThematologiaId === id)?.SectionId ?? null
    );
  }

  loadSections(): void {
    this.sectionError = '';

    this.http.get<Section[]>('api/Service/GetSections').subscribe({
      next: (sections) => {
        this.http
          .get<SectionThematologia[]>('api/Service/GetSectionThematologies')
          .subscribe({
            next: (links) => {
              this.sections = sections;
              this.sectionLinks = links;
            },
            error: () => {
              this.sectionError = 'Αποτυχία φόρτωσης ενοτήτων.';
            },
          });
      },
      error: () => {
        this.sectionError = 'Αποτυχία φόρτωσης ενοτήτων.';
      },
    });
  }

  editSection(section: Section): void {
    this.editingSectionId = section.SectionId;
    this.sectionTitle = section.Title;
  }

  cancelSection(): void {
    this.editingSectionId = null;
    this.sectionTitle = '';
  }

  saveSection(): void {
    if (this.sectionSaving || !this.sectionTitle.trim()) return;
    const endpoint =
      this.editingSectionId === null ? 'AddSection' : 'UpdateSection';
    this.sectionSaving = true;
    this.http
      .post<any>('api/Service/' + endpoint, {
        SectionId: this.editingSectionId ?? 0,
        Title: this.sectionTitle.trim(),
      })
      .subscribe({
        next: (res) => {
          this.finishSectionChange(res);
          if (res.IsSuccess) this.cancelSection();
        },
        error: () => this.failSectionChange(),
      });
  }

  deleteSection(section: Section): void {
    if (
      this.sectionSaving ||
      !window.confirm(
        `Διαγραφή ενότητας «${section.Title}»; Οι θεματολογίες θα διατηρηθούν.`,
      )
    )
      return;
    this.sectionSaving = true;
    this.http
      .post<any>('api/Service/DeleteSection/' + section.SectionId, null)
      .subscribe({
        next: (res) => {
          this.finishSectionChange(res);
          if (res.IsSuccess) {
            this.cancelSection();
            if (this.newThematologiaSectionId === section.SectionId)
              this.newThematologiaSectionId = null;
          }
        },
        error: () => this.failSectionChange(),
      });
  }

  updateTopicSection(id: number, sectionId: number | null): void {
    if (this.sectionSaving) return;
    this.sectionSaving = true;
    this.http
      .post<any>('api/Service/UpdateThematologiaSection', {
        ThematologiaId: id,
        SectionId: sectionId,
      })
      .subscribe({
        next: (res) => {
          if (res.IsSuccess) {
            this.sectionLinks = this.sectionLinks.filter(
              (x) => x.ThematologiaId !== id,
            );
            if (sectionId !== null)
              this.sectionLinks.push({
                ThematologiaId: id,
                SectionId: sectionId,
              });
          }
          this.finishSectionChange(res);
        },
        error: () => this.failSectionChange(),
      });
  }

  private finishSectionChange(res: any): void {
    this.sectionSaving = false;
    if (res.IsSuccess) {
      this.loadSections();
      this.notificationService.success('Οι αλλαγές αποθηκεύτηκαν.');
    } else {
      this.notificationService.warning(res.Message || 'Αποτυχία αποθήκευσης.');
      this.loadSections();
    }
  }

  private failSectionChange(): void {
    this.sectionSaving = false;
    this.notificationService.error('Αποτυχία αποθήκευσης.');
    this.loadSections();
  }

  loadThematologies(): void {
    this.http.get<Thematologia[]>('api/Service/GetThematologies').subscribe({
      next: (res) => {
        const availableThematologies = this.isAdmin
          ? res
          : res.filter(
            (x) =>
              !this.isExpiredThematologia({
                toDate: x.ToDate,
              }),
          );
        this.thematologies = availableThematologies;
        this.topics = availableThematologies.map((x) => ({
          id: x.Id,
          title: x.Title,
          content: '',
          fromDate: x.FromDate,
          toDate: x.ToDate,
        }));
      },
      error: (err) => {
        console.error('Load thematologies error:', err);
      },
    });
  }

  isExpiredThematologia(topic: any): boolean {
    if (!topic.toDate) {
      return false;
    }
    const expireDate = new Date(topic.toDate);
    expireDate.setHours(0, 0, 0, 0);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return expireDate < today;
  }

  saveThematologia(): void {
    if (!this.thematologiaTitle.trim()) {
      this.notificationService.warning('Συμπλήρωσε Header Θεματολογίας');
      return;
    }
    const fromDate = new Date();
    const toDate = new Date();
    toDate.setMonth(toDate.getMonth() + 1);
    const body = {
      Title: this.thematologiaTitle.trim(),
      SectionId: this.newThematologiaSectionId,
      FromDate: fromDate,
      ToDate: toDate,
    };
    this.http.post<any>('api/Service/AddThematologia', body).subscribe({
      next: (res) => {
        if (res.IsSuccess) {
          this.thematologiaTitle = '';
          this.loadSections();
          this.loadThematologies();
          this.notificationService.success(
            'Η θεματολογία αποθηκεύτηκε επιτυχώς',
          );
        } else {
          this.notificationService.warning('Κάτι πήγε λάθος');
        }
      },
      error: (err) => {
        console.error('Save thematologia error:', err);
        this.notificationService.error('Σφάλμα αποθήκευσης θεματολογίας');
      },
    });
  }

  startEditThematologia(item: Thematologia): void {
    if (!this.isAdmin || this.sectionSaving) return;
    this.editingThematologiaId = item.Id;
    this.editingThematologiaTitle = item.Title;
    this.editingFromDate = item.FromDate ? item.FromDate.substring(0, 10) : '';
    this.editingToDate = item.ToDate ? item.ToDate.substring(0, 10) : '';
  }

  cancelThematologiaEdit(): void {
    this.editingThematologiaId = null;
    this.editingThematologiaTitle = '';
    this.editingFromDate = '';
    this.editingToDate = '';
  }

  updateThematologia(item: Thematologia): void {
    if (!this.isAdmin || this.sectionSaving || this.editingThematologiaId !== item.Id) return;
    if (!this.editingThematologiaTitle.trim() || !this.editingFromDate || !this.editingToDate) {
      this.notificationService.warning('Συμπλήρωσε τίτλο και ημερομηνίες.');
      return;
    }
    if (this.editingFromDate > this.editingToDate) {
      this.notificationService.warning('Η ημερομηνία λήξης δεν μπορεί να προηγείται της έναρξης.');
      return;
    }
    this.sectionSaving = true;
    const body = {
      Id: item.Id,
      Title: this.editingThematologiaTitle.trim(),
      FromDate: this.editingFromDate + 'T00:00:00',
      ToDate: this.editingToDate + 'T00:00:00',
    };
    this.http.post<any>('api/Service/UpdateThematologia', body).subscribe({
      next: (res) => {
        this.sectionSaving = false;
        if (res.IsSuccess) {
          this.cancelThematologiaEdit();
          this.loadThematologies();
          this.loadSections();
          this.notificationService.success('Η θεματολογία ενημερώθηκε επιτυχώς.');
        } else {
          this.notificationService.error(res.Message || 'Αποτυχία ενημέρωσης.');
        }
      },
      error: () => {
        this.sectionSaving = false;
        this.notificationService.error('Σφάλμα ενημέρωσης θεματολογίας.');
      },
    });
  }

  deleteThematologia(item: Thematologia): void {
    if (!this.isAdmin || this.sectionSaving) return;
    if (!window.confirm(`Να διαγραφεί η θεματολογία "${item.Title}";`)) return;
    this.sectionSaving = true;
    this.http.post<any>(`api/Service/DeleteThematologia/${item.Id}`, {}).subscribe({
      next: (res) => {
        this.sectionSaving = false;
        if (res.IsSuccess) {
          if (this.editingThematologiaId === item.Id) this.cancelThematologiaEdit();
          if (this.selectedQuizThematologiaId === item.Id) this.selectedQuizThematologiaId = 0;
          if (this.selectedRankingThematologiaId === item.Id) {
            this.selectedRankingThematologiaId = 0;
            this.rankings = [];
          }
          this.loadThematologies();
          this.loadSections();
          this.notificationService.success('Η θεματολογία διαγράφηκε επιτυχώς.');
        } else {
          this.notificationService.error(res.Message || 'Η διαγραφή απέτυχε.');
        }
      },
      error: () => {
        this.sectionSaving = false;
        this.notificationService.error('Σφάλμα διαγραφής θεματολογίας.');
      },
    });
  }

  togglePreviewThematologia(topic: any): void {
    const id = topic.id;
    if (this.openedPreviewThematologiaId === id) {
      this.openedPreviewThematologiaId = null;
      this.previewTheories = [];
      this.previewLoading = false;
      return;
    }
    this.openedPreviewThematologiaId = id;
    this.previewTheories = [];
    this.previewLoading = true;
    this.http
      .get<any[]>(`api/Service/GetTheoriaByThematologia?thematologiaId=${id}`)
      .subscribe({
        next: (res) => {
          this.previewTheories = res ?? [];
          this.previewLoading = false;
        },
        error: (err) => {
          console.error('Load preview theories error:', err);
          this.previewTheories = [];
          this.previewLoading = false;
          this.notificationService.error('Σφάλμα φόρτωσης θεωριών');
        },
      });
  }

  openEditPage(topic: any): void {
    if (!this.isAdmin) {
      this.togglePreviewThematologia(topic);
      return;
    }
    this.router.navigate(['/edit', topic.id]);
  }

  get filteredTopics(): any[] {
    if (!this.TitleSearchText.trim()) {
      return this.topics;
    }
    const search = this.TitleSearchText.toLowerCase().trim();
    return this.topics.filter((topic) =>
      (topic.title ?? '').toLowerCase().includes(search),
    );
  }

  get selectedQuizThematologiaTitle(): string {
    const selected = this.thematologies.find(
      (t) => t.Id === this.selectedQuizThematologiaId,
    );
    return selected?.Title ?? 'Καμία επιλογή';
  }

  startQuiz(): void {
    if (!this.selectedQuizThematologiaId) {
      this.notificationService.warning('Επέλεξε Θεματολογία');
      return;
    }
    this.router
      .navigate(['/quiz-page', this.selectedQuizThematologiaId])
      .then(() => {
        this.notificationService.success('Το QUIZ ξεκίνησε');
      });
  }

  formatTime(seconds: number): string {
    if (!seconds) {
      return '00:00';
    }
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${remainingSeconds
      .toString()
      .padStart(2, '0')}`;
  }

  formatDate(date: string): string {
    if (!date) {
      return '';
    }
    return new Date(date).toLocaleString('el-GR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  loadRanking(): void {
    if (!this.selectedRankingThematologiaId) {
      this.rankings = [];
      return;
    }
    this.rankingLoading = true;
    let params = new HttpParams();
    if (this.selectedRankingDifficulty !== null) {
      params = params.set('quizDifficulty', this.selectedRankingDifficulty);
    }
    this.http
      .get<Ranking[]>(
        `api/Service/GetRanking/${this.selectedRankingThematologiaId}`,
        { params },
      )
      .subscribe({
        next: (res) => {
          this.rankings = res;
          this.rankingLoading = false;
        },
        error: (err) => {
          console.error(err);
          this.rankingLoading = false;
          this.notificationService.error('Σφάλμα φόρτωσης κατάταξης');
        },
      });
  }

  openQuizDetails(r: Ranking): void {
    if (!this.selectedRankingThematologiaId || !r.Nickname) {
      return;
    }
    this.router.navigate([
      '/quiz-details',
      this.selectedRankingThematologiaId,
      r.Nickname,
    ]);
  }

  get filteredRankings(): Ranking[] {
    let result = [...this.rankings];
    if (this.rankingSearch.trim()) {
      const search = this.rankingSearch.toLowerCase().trim();
      result = result.filter((x) => x.Nickname.toLowerCase().includes(search));
    }
    if (this.rankingDate) {
      result = result.filter(
        (x) => x.CreateDate?.substring(0, 10) === this.rankingDate,
      );
    }
    if (this.showOnlyBestPerUser) {
      const bestMap = new Map<string, Ranking>();
      result.forEach((item) => {
        const key = item.Nickname || 'Χρήστης';
        const existing = bestMap.get(key);
        if (
          !existing ||
          item.CorrectAnswers > existing.CorrectAnswers ||
          (item.CorrectAnswers === existing.CorrectAnswers &&
            item.Percentage > existing.Percentage) ||
          (item.CorrectAnswers === existing.CorrectAnswers &&
            item.Percentage === existing.Percentage &&
            item.TotalSeconds < existing.TotalSeconds)
        ) {
          bestMap.set(key, item);
        }
      });
      result = Array.from(bestMap.values());
    }
    return result.sort(
      (a, b) =>
        b.CorrectAnswers - a.CorrectAnswers ||
        b.Percentage - a.Percentage ||
        a.TotalSeconds - b.TotalSeconds,
    );
  }

  clearRankingFilters(): void {
    this.showOnlyBestPerUser = false;
    this.rankingSearch = '';
    this.rankingDate = '';
  }

  togglePointsPopover(event: MouseEvent): void {
    event.stopPropagation();
    this.showPointsPopover = !this.showPointsPopover;
  }

  get calendarDays(): (Date | null)[] {
    const firstDay = new Date(this.calendarYear, this.calendarMonth, 1);
    const daysInMonth = new Date(
      this.calendarYear,
      this.calendarMonth + 1,
      0,
    ).getDate();
    const offset = (firstDay.getDay() + 6) % 7;
    const days: (Date | null)[] = Array(offset).fill(null);
    for (let day = 1; day <= daysInMonth; day++) {
      days.push(new Date(this.calendarYear, this.calendarMonth, day));
    }
    while (days.length % 7 !== 0) days.push(null);
    return days;
  }

  changeCalendarMonth(direction: number): void {
    const nextMonth = this.calendarMonth + direction;
    if (nextMonth < 0 || nextMonth > 11) {
      return;
    }
    this.calendarMonth = nextMonth;
    this.selectedCalendarDate = null;
  }

  selectCalendarDate(date: Date): void {
    this.selectedCalendarDate = date;
  }

  isCalendarToday(date: Date): boolean {
    const today = new Date();
    return (
      date.getFullYear() === today.getFullYear() &&
      date.getMonth() === today.getMonth() &&
      date.getDate() === today.getDate()
    );
  }

  isCalendarSelected(date: Date): boolean {
    return (
      this.selectedCalendarDate !== null &&
      date.getFullYear() === this.selectedCalendarDate.getFullYear() &&
      date.getMonth() === this.selectedCalendarDate.getMonth() &&
      date.getDate() === this.selectedCalendarDate.getDate()
    );
  }

  loadCalendarEvents(): void {
    this.calendarLoading = true;
    this.calendarError = '';
    this.calendarService.getEvents(this.calendarYear).subscribe({
      next: (events) => {
        this.calendarEvents = (events ?? []).map((event) => ({
          ...event,
          id: event.id ?? (event as any).Id,
          title: event.title ?? (event as any).Title,
          description: event.description ?? (event as any).Description ?? null,
          eventDate: event.eventDate ?? (event as any).EventDate,
          startTime: event.startTime ?? (event as any).StartTime ?? null,
          endTime: event.endTime ?? (event as any).EndTime ?? null,
        }));
        this.calendarLoading = false;
      },
      error: (error) => {
        console.error('Calendar GetEvents:', error);
        this.calendarError = 'Δεν ήταν δυνατή η φόρτωση των δραστηριοτήτων.';
        this.calendarLoading = false;
      },
    });
  }

  getEventsForDate(date: Date | null): CalendarEvent[] {
    if (!date) return [];
    const key = this.toCalendarDateString(date);
    return this.calendarEvents.filter(
      (event) =>
        typeof event.eventDate === 'string' &&
        event.eventDate.substring(0, 10) === key,
    );
  }

  formatCalendarTime(time: string | null): string {
    return time ? time.substring(0, 5) : '';
  }

  private toCalendarDateString(date: Date): string {
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${date.getFullYear()}-${month}-${day}`;
  }

  openCalendarEventModal(date?: Date): void {
    if (!this.isAdmin) return;
    this.calendarEventTitle = '';
    this.calendarEventDescription = '';
    this.calendarEventStartTime = '';
    this.calendarEventEndTime = '';
    this.calendarEventDate = this.toCalendarDateString(
      date ??
      this.selectedCalendarDate ??
      new Date(this.calendarYear, this.calendarMonth, 1),
    );
    this.showCalendarEventModal = true;
  }

  closeCalendarEventModal(): void {
    if (!this.calendarSaving) this.showCalendarEventModal = false;
  }

  addCalendarEvent(): void {
    if (!this.isAdmin || this.calendarSaving) return;
    const title = this.calendarEventTitle.trim();
    const eventDate = this.calendarEventDate;
    if (!title || !eventDate) {
      this.notificationService.warning('Συμπλήρωσε τίτλο και ημερομηνία.');
      return;
    }
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(eventDate) ||
      Number(eventDate.substring(0, 4)) !== this.calendarYear
    ) {
      this.notificationService.warning(
        `Επίλεξε ημερομηνία μέσα στο ${this.calendarYear}.`,
      );
      return;
    }
    if (
      this.calendarEventStartTime &&
      this.calendarEventEndTime &&
      this.calendarEventEndTime <= this.calendarEventStartTime
    ) {
      this.notificationService.warning(
        'Η ώρα λήξης πρέπει να είναι μετά την ώρα έναρξης.',
      );
      return;
    }
    const body = {
      title,
      description: this.calendarEventDescription.trim() || null,
      eventDate: `${eventDate}T00:00:00`,
      startTime: this.calendarEventStartTime
        ? `${this.calendarEventStartTime}:00`
        : null,
      endTime: this.calendarEventEndTime
        ? `${this.calendarEventEndTime}:00`
        : null,
    };
    this.calendarSaving = true;
    this.calendarService.addEvent(body).subscribe({
      next: () => {
        this.calendarSaving = false;
        this.showCalendarEventModal = false;
        this.calendarMonth = Number(eventDate.substring(5, 7)) - 1;
        this.selectedCalendarDate = new Date(`${eventDate}T12:00:00`);
        this.notificationService.success('Η δραστηριότητα αποθηκεύτηκε.');
        this.loadCalendarEvents();
      },
      error: (error) => {
        console.error('Calendar AddEvent:', error);
        this.calendarSaving = false;
        this.notificationService.error(
          `Αποτυχία αποθήκευσης (${error.status || 'δίκτυο'}).`,
        );
      },
    });
  }

  deleteCalendarEvent(event: CalendarEvent, mouseEvent: MouseEvent): void {
    mouseEvent.stopPropagation();
    if (!this.isAdmin || this.deletingCalendarEventId !== null) return;
    if (!window.confirm(`Να διαγραφεί η δραστηριότητα «${event.title}»;`))
      return;
    this.deletingCalendarEventId = event.id;
    this.calendarService.deleteEvent(event.id).subscribe({
      next: () => {
        this.deletingCalendarEventId = null;
        this.notificationService.success('Η δραστηριότητα διαγράφηκε.');
        this.loadCalendarEvents();
      },
      error: (error) => {
        console.error('Calendar DeleteEvent:', error);
        this.deletingCalendarEventId = null;
        this.notificationService.error(
          `Αποτυχία διαγραφής (${error.status || 'δίκτυο'}).`,
        );
      },
    });
  }

  loadUsers(): void {
    this.http.get<User[]>('api/Auth/GetUsers').subscribe({
      next: (res) => {
        this.users = res;
      },
      error: (err) => {
        console.error('Load users error:', err);
      },
    });
  }

  openUserDetailsPopup(): void {
    this.showUserDetailsPopup = true;
    if (this.users.length === 0) {
      this.loadUsers();
    }
  }

  closeUserDetailsPopup(): void {
    this.showUserDetailsPopup = false;
    this.selectedUserId = null;
    this.userSearchText = '';
  }

  onPickerUserChange(): void {
    this.userSearchText = '';
    this.newPin = '';
    this.confirmPin = '';
  }

  get filteredUsers(): User[] {
    if (!this.userSearchText.trim()) {
      return [];
    }
    const search = this.userSearchText.toLowerCase().trim();
    return this.users.filter(
      (u) =>
        (u.Nickname ?? '').toLowerCase().includes(search) ||
        (u.Email ?? '').toLowerCase().includes(search),
    );
  }

  get selectedPopupUser(): User | null {
    if (!this.selectedUserId) {
      return null;
    }
    return this.users.find((u) => u.Id === this.selectedUserId) ?? null;
  }

  selectUserFromPopup(user: User): void {
    this.selectedUserId = user.Id;
    this.newPin = '';
    this.confirmPin = '';
  }

  changeUserPin(): void {
    const userId = this.isAdmin ? this.selectedUserId : this.user?.Id;
    if (!userId) {
      this.notificationService.warning('Δεν επιλέχθηκε χρήστης.');
      return;
    }
    if (this.newPin !== this.confirmPin) {
      this.notificationService.warning('Τα PIN δεν ταιριάζουν.');
      return;
    }
    if (this.newPin.length < 4) {
      this.notificationService.warning(
        'Το PIN πρέπει να αποτελείται από τουλάχιστον 4 χαρακτήρες.',
      );
      return;
    }
    const body = {
      userId: userId,
      pin: this.newPin,
    };
    this.http.post('api/Auth/ChangeUserPin', body).subscribe({
      next: () => {
        this.notificationService.success('Το PIN άλλαξε επιτυχώς.');
        this.newPin = '';
        this.confirmPin = '';
      },
      error: () => {
        this.notificationService.error('Σφάλμα αλλαγής PIN.');
      },
    });
  }

  openAddUserForm(): void {
    this.showAddUser = !this.showAddUser;
  }

  saveNewUser(): void {
    if (!this.newUserEmail.trim()) {
      this.notificationService.warning('Συμπληρώστε email.');
      return;
    }
    this.http
      .post<any>('api/Service/AddUser', {
        Email: this.newUserEmail,
      })
      .subscribe({
        next: (res) => {
          if (res.IsSuccess) {
            this.notificationService.success(res.Message);
            this.newUserEmail = '';
            this.showAddUser = false;
            this.loadUsers();
          } else {
            this.notificationService.warning(res.Message);
          }
        },
        error: (err) => {
          console.error(err);
          this.notificationService.error('Σφάλμα δημιουργίας χρήστη.');
        },
      });
  }

  cancelAddUser(): void {
    this.newUserEmail = '';
    this.showAddUser = false;
  }

  toggleUserActive(user: User): void {
    if (!user || user.RoleId === 99) {
      return;
    }
    const isActive = !user.IsActive;
    this.http
      .post<any>('api/Service/ChangeUserStatus', {
        UserId: user.Id,
        IsActive: isActive,
      })
      .subscribe({
        next: (res) => {
          if (!res.IsSuccess) {
            this.notificationService.warning(res.Message);
            return;
          }
          user.IsActive = isActive;
          this.notificationService.success(res.Message);
        },
        error: () => {
          this.notificationService.error('Σφάλμα αλλαγής κατάστασης.');
        },
      });
  }

  importUsersExcel(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) {
      return;
    }
    const formData = new FormData();
    formData.append('file', file);
    this.http.post<any>('api/Service/ImportUsersExcel', formData).subscribe({
      next: (res) => {
        if (res.IsSuccess) {
          this.notificationService.success(res.Message);
          this.loadUsers();
        } else {
          this.notificationService.warning(res.Message);
        }
      },
      error: () => {
        this.notificationService.error('Σφάλμα εισαγωγής Excel.');
      },
    });
  }

  downloadUsersExcelTemplate(): void {
    this.http
      .get('api/Service/DownloadUsersExcelTemplate', {
        responseType: 'blob',
      })
      .subscribe({
        next: (blob) => {
          const url = window.URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = 'UsersImportTemplate.xlsx';
          a.click();
          window.URL.revokeObjectURL(url);
        },
        error: () => {
          this.notificationService.error('Σφάλμα λήψης Excel.');
        },
      });
  }
}
