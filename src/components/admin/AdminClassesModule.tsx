import {
  BookOpen,
  CalendarDays,
  Check,
  CheckCircle2,
  ClipboardList,
  Download,
  Edit3,
  ExternalLink,
  FileText,
  GraduationCap,
  Lock,
  Newspaper,
  Pin,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Unlock,
  UserCheck,
  Users,
  UserX,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useMemo, useState } from 'react';
import {
  derivePrivateClassCode,
  downloadAttachedDocumentFile,
  downloadClassMaterialTxt,
  formatMaterialFileSize,
} from '../../data/studentPortalData';
import type {
  AssignmentSubmission,
  ClassAssignment,
  ClassFeedPost,
  ClassJoinRequest,
  ClassMaterial,
  ClassScheduleSlot,
  Exam,
  GradeLevel,
  SubjectId,
  TeacherPrivateClass,
  UserAccount,
} from '../../types/exam';
import { localizeGradeText, localizeSubjectName, useLanguage } from '../../utils/i18n';
import {
  formatGradeLabel,
  formatScoreVi,
  generateClassCode5,
  getSubjectMeta,
  isValidClassCode5,
  sanitizeClassCodeInput,
} from '../../utils/scoring2025';
import { useSubjects } from '../../utils/subjectStore';
import { ClassAvatar } from '../ClassAvatar';
import { GradeInputControl } from '../GradeInputControl';
import { SubjectSearchSelect } from '../SubjectSearchSelect';
import { WeeklyCalendarSchedule } from '../WeeklyCalendarSchedule';

interface AdminClassesModuleProps {
  currentUser: UserAccount | null;
  accounts: UserAccount[];
  privateClasses: TeacherPrivateClass[];
  classJoinRequests: ClassJoinRequest[];
  classMaterials: ClassMaterial[];
  classAssignments: ClassAssignment[];
  assignmentSubmissions: AssignmentSubmission[];
  classSchedules: ClassScheduleSlot[];
  classFeedPosts: ClassFeedPost[];
  exams: Exam[];
  onAddPrivateClass?: (cls: TeacherPrivateClass) => { ok: boolean; error?: string } | void;
  onUpdatePrivateClass?: (cls: TeacherPrivateClass) => void;
  onDeletePrivateClass?: (id: string) => void;
  onReviewJoinRequest?: (requestId: string, decision: 'approved' | 'rejected') => void;
  onRemoveClassMember?: (classId: string, studentUserId: string) => void;
  onDeleteClassMaterial?: (id: string) => void;
  onDeleteClassAssignment?: (id: string) => void;
  onDeleteAssignmentSubmission?: (id: string) => void;
  onAddScheduleSlot?: (slot: ClassScheduleSlot) => void;
  onUpdateScheduleSlot?: (slot: ClassScheduleSlot) => void;
  onDeleteScheduleSlot?: (id: string) => void;
  onAddClassFeedPost?: (post: ClassFeedPost) => void;
  onUpdateClassFeedPost?: (post: ClassFeedPost) => void;
  onDeleteClassFeedPost?: (id: string) => void;
  onEnterClass?: (classId: string) => void;
}

type ClassesSubTab = 'classes' | 'requests' | 'feed' | 'resources' | 'schedule';
type ResourceKind = 'materials' | 'assignments' | 'submissions';

export function AdminClassesModule({
  currentUser,
  accounts,
  privateClasses,
  classJoinRequests,
  classMaterials,
  classAssignments,
  assignmentSubmissions,
  classSchedules,
  classFeedPosts,
  exams,
  onAddPrivateClass,
  onUpdatePrivateClass,
  onDeletePrivateClass,
  onReviewJoinRequest,
  onRemoveClassMember,
  onDeleteClassMaterial,
  onDeleteClassAssignment,
  onDeleteAssignmentSubmission,
  onAddScheduleSlot,
  onUpdateScheduleSlot,
  onDeleteScheduleSlot,
  onAddClassFeedPost,
  onUpdateClassFeedPost,
  onDeleteClassFeedPost,
  onEnterClass,
}: AdminClassesModuleProps) {
  useSubjects();
  const { language, tx } = useLanguage();

  const [subTab, setSubTab] = useState<ClassesSubTab>('classes');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

  // Class list & create/edit state
  const [classSearch, setClassSearch] = useState('');
  const [showCreateClass, setShowCreateClass] = useState(false);
  const [newClassName, setNewClassName] = useState('');
  const [newClassCode, setNewClassCode] = useState(() =>
    generateClassCode5({ grade: 12, subject: 'toan', name: '' }),
  );
  const [newClassGrade, setNewClassGrade] = useState<GradeLevel>(12);
  const [newClassSubject, setNewClassSubject] = useState<SubjectId>('toan');
  const [newClassOwnerId, setNewClassOwnerId] = useState<string>(currentUser?.id ?? '');
  const [newClassRequireApproval, setNewClassRequireApproval] = useState(true);
  const [newClassDesc, setNewClassDesc] = useState('');

  const [editingClassId, setEditingClassId] = useState<string | null>(null);
  const [editClassName, setEditClassName] = useState('');
  const [editClassCode, setEditClassCode] = useState('');
  const [editClassGrade, setEditClassGrade] = useState<GradeLevel>(12);
  const [editClassSubject, setEditClassSubject] = useState<SubjectId>('toan');
  const [editClassOwnerId, setEditClassOwnerId] = useState('');
  const [editClassRequireApproval, setEditClassRequireApproval] = useState(true);
  const [editClassDesc, setEditClassDesc] = useState('');
  const [confirmDeleteClassId, setConfirmDeleteClassId] = useState<string | null>(null);

  // Requests & members state
  const [reqStatusFilter, setReqStatusFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [reqClassFilter, setReqClassFilter] = useState<string>('all');
  const [reqSearch, setReqSearch] = useState('');
  const [confirmRemoveMemberKey, setConfirmRemoveMemberKey] = useState<string | null>(null);

  // Feed state
  const [feedClassFilter, setFeedClassFilter] = useState<string>('all');
  const [feedSearch, setFeedSearch] = useState('');
  const [showCreatePost, setShowCreatePost] = useState(false);
  const [postClassId, setPostClassId] = useState<string>(privateClasses[0]?.id ?? '');
  const [postTitle, setPostTitle] = useState('');
  const [postContent, setPostContent] = useState('');
  const [postPinned, setPostPinned] = useState(false);
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [editPostTitle, setEditPostTitle] = useState('');
  const [editPostContent, setEditPostContent] = useState('');
  const [confirmDeletePostId, setConfirmDeletePostId] = useState<string | null>(null);

  // Resources state
  const [resourceKind, setResourceKind] = useState<ResourceKind>('materials');
  const [resourceClassFilter, setResourceClassFilter] = useState<string>('all');
  const [resourceSearch, setResourceSearch] = useState('');
  const [previewMaterial, setPreviewMaterial] = useState<ClassMaterial | null>(null);
  const [confirmDeleteResourceId, setConfirmDeleteResourceId] = useState<string | null>(null);

  const classMap = useMemo(
    () => new Map(privateClasses.map((pc) => [pc.id, pc])),
    [privateClasses],
  );

  const staffAccounts = useMemo(
    () => accounts.filter((a) => a.role === 'teacher' || a.role === 'admin'),
    [accounts],
  );

  const allCodesSet = useMemo(
    () => new Set(privateClasses.map((pc) => derivePrivateClassCode(pc).toUpperCase())),
    [privateClasses],
  );

  const pendingReqCount = useMemo(
    () => classJoinRequests.filter((r) => r.status === 'pending').length,
    [classJoinRequests],
  );

  const approvedReqCount = useMemo(
    () => classJoinRequests.filter((r) => r.status === 'approved').length,
    [classJoinRequests],
  );

  const filteredClasses = useMemo(() => {
    const q = classSearch.trim().toLowerCase();
    if (!q) return privateClasses;
    return privateClasses.filter((pc) => {
      const code = derivePrivateClassCode(pc).toLowerCase();
      const subj = localizeSubjectName(
        pc.subject ?? 'toan',
        getSubjectMeta(pc.subject ?? 'toan').name,
        language,
      ).toLowerCase();
      return (
        pc.name.toLowerCase().includes(q) ||
        code.includes(q) ||
        pc.ownerTeacherName.toLowerCase().includes(q) ||
        subj.includes(q)
      );
    });
  }, [classSearch, language, privateClasses]);

  const filteredRequests = useMemo(() => {
    const q = reqSearch.trim().toLowerCase();
    return classJoinRequests.filter((req) => {
      if (reqStatusFilter !== 'all' && req.status !== reqStatusFilter) return false;
      if (reqClassFilter !== 'all' && req.classId !== reqClassFilter) return false;
      if (!q) return true;
      const clsName = classMap.get(req.classId)?.name.toLowerCase() ?? '';
      return (
        req.studentName.toLowerCase().includes(q) ||
        (req.studentSbd ?? '').toLowerCase().includes(q) ||
        (req.studentEmail ?? '').toLowerCase().includes(q) ||
        req.classCode.toLowerCase().includes(q) ||
        clsName.includes(q)
      );
    });
  }, [classJoinRequests, classMap, reqClassFilter, reqSearch, reqStatusFilter]);

  const filteredFeedPosts = useMemo(() => {
    const q = feedSearch.trim().toLowerCase();
    const list = classFeedPosts.filter((p) => {
      if (feedClassFilter !== 'all' && p.classId !== feedClassFilter) return false;
      if (!q) return true;
      const clsName = classMap.get(p.classId)?.name.toLowerCase() ?? '';
      return (
        p.title.toLowerCase().includes(q) ||
        p.content.toLowerCase().includes(q) ||
        p.ownerTeacherName.toLowerCase().includes(q) ||
        clsName.includes(q)
      );
    });
    return [...list].sort((a, b) => {
      if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [classFeedPosts, classMap, feedClassFilter, feedSearch]);

  const filteredMaterials = useMemo(() => {
    const q = resourceSearch.trim().toLowerCase();
    return classMaterials.filter((m) => {
      if (resourceClassFilter !== 'all' && m.classId !== resourceClassFilter) return false;
      if (!q) return true;
      return (
        m.title.toLowerCase().includes(q) ||
        m.summary.toLowerCase().includes(q) ||
        m.ownerTeacherName.toLowerCase().includes(q)
      );
    });
  }, [classMaterials, resourceClassFilter, resourceSearch]);

  const filteredAssignments = useMemo(() => {
    const q = resourceSearch.trim().toLowerCase();
    return classAssignments.filter((a) => {
      if (resourceClassFilter !== 'all' && a.classId !== resourceClassFilter) return false;
      if (!q) return true;
      return (
        a.title.toLowerCase().includes(q) ||
        a.description.toLowerCase().includes(q) ||
        a.ownerTeacherName.toLowerCase().includes(q)
      );
    });
  }, [classAssignments, resourceClassFilter, resourceSearch]);

  const assignmentMap = useMemo(
    () => new Map(classAssignments.map((a) => [a.id, a])),
    [classAssignments],
  );

  const filteredAssignmentSubs = useMemo(() => {
    const q = resourceSearch.trim().toLowerCase();
    return assignmentSubmissions.filter((s) => {
      if (resourceClassFilter !== 'all' && s.classId !== resourceClassFilter) return false;
      if (!q) return true;
      const asgTitle = assignmentMap.get(s.assignmentId)?.title.toLowerCase() ?? '';
      return (
        s.studentName.toLowerCase().includes(q) ||
        (s.studentSbd ?? '').toLowerCase().includes(q) ||
        asgTitle.includes(q)
      );
    });
  }, [assignmentMap, assignmentSubmissions, resourceClassFilter, resourceSearch]);

  const handleCreateClass = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!onAddPrivateClass) return;

    const cleanName = newClassName.trim();
    if (cleanName.length < 2) {
      setFeedback({
        type: 'err',
        msg: tx('Tên lớp phải có ít nhất 2 ký tự.', 'Class name must be at least 2 characters.'),
      });
      return;
    }
    const cleanCode = sanitizeClassCodeInput(newClassCode);
    if (!isValidClassCode5(cleanCode)) {
      setFeedback({
        type: 'err',
        msg: tx(
          'Mã lớp phải gồm đúng 5 ký tự (3 chữ hoa + 2 số), VD: 4T9KA.',
          'Class code must be 5 characters (3 uppercase letters + 2 digits), e.g. 4T9KA.',
        ),
      });
      return;
    }
    if (allCodesSet.has(cleanCode)) {
      setFeedback({
        type: 'err',
        msg: tx(`Mã lớp "${cleanCode}" đã tồn tại.`, `Class code "${cleanCode}" already exists.`),
      });
      return;
    }
    if (!newClassSubject.trim()) {
      setFeedback({
        type: 'err',
        msg: tx('Vui lòng chọn môn học cho lớp.', 'Please select a subject for the class.'),
      });
      return;
    }

    const selectedOwner =
      staffAccounts.find((a) => a.id === newClassOwnerId) ?? currentUser;
    const created: TeacherPrivateClass = {
      id: `pclass_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      classCode: cleanCode,
      name: cleanName,
      grade: newClassGrade,
      subject: newClassSubject,
      description: newClassDesc.trim() || undefined,
      requireApproval: newClassRequireApproval,
      ownerTeacherId: selectedOwner?.id ?? 'admin_system',
      ownerTeacherName: selectedOwner?.fullName ?? tx('Quản trị viên', 'Administrator'),
      createdAt: new Date().toISOString(),
    };

    const res = onAddPrivateClass(created);
    if (res && !res.ok) {
      setFeedback({
        type: 'err',
        msg: res.error ?? tx('Không thể tạo lớp học.', 'Could not create class.'),
      });
      return;
    }

    setNewClassName('');
    setNewClassDesc('');
    setNewClassCode(
      generateClassCode5({
        grade: newClassGrade,
        subject: newClassSubject,
        name: '',
        excludeCodes: new Set([...allCodesSet, cleanCode]),
      }),
    );
    setShowCreateClass(false);
    setFeedback({
      type: 'ok',
      msg: tx(
        `Đã tạo lớp "${created.name}" (${cleanCode}) thành công.`,
        `Created class "${created.name}" (${cleanCode}) successfully.`,
      ),
    });
  };

  const startEditClass = (pc: TeacherPrivateClass) => {
    setEditingClassId(pc.id);
    setEditClassName(pc.name);
    setEditClassCode(derivePrivateClassCode(pc));
    setEditClassGrade(pc.grade);
    setEditClassSubject(pc.subject ?? 'toan');
    setEditClassOwnerId(pc.ownerTeacherId);
    setEditClassRequireApproval(pc.requireApproval !== false);
    setEditClassDesc(pc.description ?? '');
    setConfirmDeleteClassId(null);
    setFeedback(null);
  };

  const handleSaveEditClass = (pc: TeacherPrivateClass) => {
    if (!onUpdatePrivateClass) return;
    const cleanName = editClassName.trim();
    if (cleanName.length < 2) {
      setFeedback({
        type: 'err',
        msg: tx('Tên lớp tối thiểu 2 ký tự.', 'Class name must be at least 2 characters.'),
      });
      return;
    }
    const cleanCode = sanitizeClassCodeInput(editClassCode);
    if (!isValidClassCode5(cleanCode)) {
      setFeedback({
        type: 'err',
        msg: tx(
          'Mã lớp phải gồm đúng 5 ký tự (3 chữ hoa + 2 số).',
          'Class code must be 5 characters (3 uppercase letters + 2 digits).',
        ),
      });
      return;
    }
    const duplicate = privateClasses.some(
      (other) => other.id !== pc.id && derivePrivateClassCode(other) === cleanCode,
    );
    if (duplicate) {
      setFeedback({
        type: 'err',
        msg: tx(`Mã lớp "${cleanCode}" đã thuộc lớp khác.`, `Class code "${cleanCode}" is in use.`),
      });
      return;
    }
    const owner = staffAccounts.find((a) => a.id === editClassOwnerId);
    onUpdatePrivateClass({
      ...pc,
      name: cleanName,
      classCode: cleanCode,
      grade: editClassGrade,
      subject: editClassSubject,
      description: editClassDesc.trim() || undefined,
      requireApproval: editClassRequireApproval,
      ownerTeacherId: owner?.id ?? pc.ownerTeacherId,
      ownerTeacherName: owner?.fullName ?? pc.ownerTeacherName,
    });
    setEditingClassId(null);
    setFeedback({
      type: 'ok',
      msg: tx(`Đã cập nhật lớp "${cleanName}".`, `Updated class "${cleanName}".`),
    });
  };

  const handleCreatePost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onAddClassFeedPost) return;
    const targetCls = classMap.get(postClassId) ?? privateClasses[0];
    if (!targetCls) {
      setFeedback({
        type: 'err',
        msg: tx('Cần ít nhất 1 lớp học để đăng thông báo.', 'Need at least 1 class to post.'),
      });
      return;
    }
    if (!postTitle.trim()) {
      setFeedback({
        type: 'err',
        msg: tx('Vui lòng nhập tiêu đề thông báo.', 'Please enter a post title.'),
      });
      return;
    }
    const nowIso = new Date().toISOString();
    onAddClassFeedPost({
      id: `cfeed_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      classId: targetCls.id,
      title: postTitle.trim(),
      content: postContent.trim(),
      pinned: postPinned,
      ownerTeacherId: currentUser?.id ?? targetCls.ownerTeacherId,
      ownerTeacherName: currentUser?.fullName ?? tx('Quản trị viên', 'Administrator'),
      createdAt: nowIso,
    });
    setPostTitle('');
    setPostContent('');
    setPostPinned(false);
    setShowCreatePost(false);
    setFeedback({
      type: 'ok',
      msg: tx(
        `Đã đăng thông báo vào lớp "${targetCls.name}".`,
        `Published notice to "${targetCls.name}".`,
      ),
    });
  };

  const subTabs: { id: ClassesSubTab; label: string; count?: number; icon: typeof GraduationCap }[] = [
    {
      id: 'classes',
      label: tx('Lớp học', 'Classes'),
      count: privateClasses.length,
      icon: GraduationCap,
    },
    {
      id: 'requests',
      label: tx('Duyệt & Thành viên', 'Requests & Members'),
      count: pendingReqCount > 0 ? pendingReqCount : approvedReqCount,
      icon: ClipboardList,
    },
    {
      id: 'feed',
      label: tx('Bảng tin lớp', 'Class Feed'),
      count: classFeedPosts.length,
      icon: Newspaper,
    },
    {
      id: 'resources',
      label: tx('Tài liệu & Bài tập', 'Materials & Assignments'),
      count: classMaterials.length + classAssignments.length,
      icon: BookOpen,
    },
    {
      id: 'schedule',
      label: tx('Lịch học toàn hệ thống', 'Schedules'),
      count: classSchedules.length,
      icon: CalendarDays,
    },
  ];

  return (
    <div className="space-y-5">
      {/* Compact Sub-navigation Bar with animated pill */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-2.5 dark:border-slate-800 dark:bg-slate-900">
        <div
          role="tablist"
          aria-label={tx('Phân mục quản lý lớp học', 'Class management subsections')}
          className="flex flex-wrap items-center gap-1"
        >
          {subTabs.map((item) => {
            const Icon = item.icon;
            const selected = subTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => {
                  setSubTab(item.id);
                  setFeedback(null);
                }}
                className={`relative inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  selected
                    ? 'text-blue-700 dark:text-blue-300'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100'
                }`}
              >
                {selected && (
                  <motion.span
                    layoutId="admin-classes-subtab"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-lg bg-blue-50 ring-1 ring-inset ring-blue-200 dark:bg-blue-950/60 dark:ring-blue-800/70"
                  />
                )}
                <Icon className="relative z-10 h-3.5 w-3.5 shrink-0" />
                <span className="relative z-10">{item.label}</span>
                {item.count !== undefined && (
                  <span className="relative z-10 font-mono text-[11px] tabular-nums opacity-75">
                    ({item.count})
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <p className="hidden px-2 font-mono text-[11px] text-slate-500 tabular-nums lg:block dark:text-slate-400">
          {privateClasses.length} {tx('lớp', 'classes')} · {approvedReqCount}{' '}
          {tx('thành viên', 'members')} · {pendingReqCount} {tx('chờ duyệt', 'pending')}
        </p>
      </div>

      {/* Feedback Banner */}
      <AnimatePresence>
        {feedback && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16 }}
            role={feedback.type === 'err' ? 'alert' : 'status'}
            className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-xs font-medium ${
              feedback.type === 'err'
                ? 'border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300'
                : 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300'
            }`}
          >
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{feedback.msg}</span>
            </div>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              aria-label={tx('Đóng thông báo', 'Dismiss')}
              className="cursor-pointer rounded p-0.5 hover:bg-black/5 dark:hover:bg-white/10"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Sub-tab content */}
      <AnimatePresence mode="wait">
        {subTab === 'classes' && (
          <motion.div
            key="sub-classes"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            className="space-y-4"
          >
            {/* Toolbar */}
            <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-900">
              <div className="relative max-w-md flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={classSearch}
                  onChange={(e) => setClassSearch(e.target.value)}
                  placeholder={tx(
                    'Tìm tên lớp, mã lớp 5 ký tự, giáo viên, môn học...',
                    'Search class name, 5-char code, teacher, subject...',
                  )}
                  className="h-9 w-full rounded-lg border border-slate-300 bg-white pr-8 pl-9 text-xs text-slate-900 focus:border-blue-700 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
                {classSearch && (
                  <button
                    type="button"
                    onClick={() => setClassSearch('')}
                    aria-label={tx('Xóa tìm kiếm', 'Clear search')}
                    className="absolute top-1/2 right-2 -translate-y-1/2 cursor-pointer text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {onAddPrivateClass && (
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateClass((v) => !v);
                    setFeedback(null);
                  }}
                  className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>
                    {showCreateClass
                      ? tx('Ẩn form tạo lớp', 'Hide Form')
                      : tx('Tạo lớp học mới', 'Create Class')}
                  </span>
                </button>
              )}
            </div>

            {/* Expandable Create Class Drawer */}
            <AnimatePresence>
              {showCreateClass && (
                <motion.form
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.18 }}
                  onSubmit={handleCreateClass}
                  className="rounded-xl border border-blue-200 bg-white p-5 shadow-xs dark:border-blue-900/60 dark:bg-slate-900"
                >
                  <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
                    <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-50">
                      {tx('Tạo lớp học mới (Không giới hạn số lượng cho Admin)', 'Create New Class (Unlimited for Admin)')}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setShowCreateClass(false)}
                      className="cursor-pointer rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                        {tx('Tên lớp học', 'Class Name')}
                      </label>
                      <input
                        type="text"
                        required
                        value={newClassName}
                        onChange={(e) => setNewClassName(e.target.value)}
                        placeholder={tx('VD: Lớp 12A1 Ôn thi THPT', 'e.g. Grade 12A1 Prep')}
                        className="mt-1.5 h-9 w-full rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between">
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                          {tx('Mã lớp (5 ký tự)', 'Class Code (5 chars)')}
                        </label>
                        <button
                          type="button"
                          onClick={() =>
                            setNewClassCode(
                              generateClassCode5({
                                grade: newClassGrade,
                                subject: newClassSubject,
                                name: newClassName,
                                excludeCodes: allCodesSet,
                              }),
                            )
                          }
                          className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-blue-700 hover:underline dark:text-blue-400"
                        >
                          <RefreshCw className="h-3 w-3" />
                          <span>{tx('Đổi mã', 'Random')}</span>
                        </button>
                      </div>
                      <input
                        type="text"
                        required
                        maxLength={5}
                        value={newClassCode}
                        onChange={(e) => setNewClassCode(sanitizeClassCodeInput(e.target.value))}
                        className="mt-1.5 h-9 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono text-xs font-bold tracking-wider uppercase text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                        {tx('Giáo viên / Admin phụ trách', 'Owner Teacher / Admin')}
                      </label>
                      <select
                        value={newClassOwnerId}
                        onChange={(e) => setNewClassOwnerId(e.target.value)}
                        className="mt-1.5 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                      >
                        {staffAccounts.map((acc) => (
                          <option key={acc.id} value={acc.id}>
                            {acc.fullName} ({acc.role === 'admin' ? 'Admin' : 'GV'} · {acc.id})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                        {tx('Môn học', 'Subject')}
                      </label>
                      <SubjectSearchSelect
                        compact
                        value={newClassSubject}
                        onChange={(val) => setNewClassSubject(val)}
                        placeholder={tx('Tìm môn học...', 'Search subject...')}
                        ariaLabel={tx('Chọn môn học lớp', 'Select class subject')}
                        currentUser={currentUser}
                        className="mt-1.5"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                        {tx('Khối lớp', 'Grade')}
                      </label>
                      <GradeInputControl
                        compact
                        value={newClassGrade}
                        onChange={(g) => setNewClassGrade(g)}
                        className="mt-1.5"
                      />
                    </div>

                    <div className="flex items-end">
                      <label className="flex h-9 w-full cursor-pointer items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-200">
                        <span>{tx('Yêu cầu duyệt khi xin vào lớp', 'Require join approval')}</span>
                        <input
                          type="checkbox"
                          checked={newClassRequireApproval}
                          onChange={(e) => setNewClassRequireApproval(e.target.checked)}
                          className="h-4 w-4 rounded border-slate-300 text-blue-700"
                        />
                      </label>
                    </div>

                    <div className="sm:col-span-2 lg:col-span-3">
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                        {tx('Mô tả lớp học', 'Description')}
                      </label>
                      <input
                        type="text"
                        value={newClassDesc}
                        onChange={(e) => setNewClassDesc(e.target.value)}
                        placeholder={tx(
                          'Mô tả mục tiêu học tập, lịch học dự kiến...',
                          'Study goals, expected schedule...',
                        )}
                        className="mt-1.5 h-9 w-full rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                      />
                    </div>
                  </div>

                  <div className="mt-4 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowCreateClass(false)}
                      className="cursor-pointer rounded-lg border border-slate-300 px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      {tx('Hủy', 'Cancel')}
                    </button>
                    <button
                      type="submit"
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>{tx('Lưu & Tạo lớp', 'Create Class')}</span>
                    </button>
                  </div>
                </motion.form>
              )}
            </AnimatePresence>

            {/* Classes Grid */}
            {filteredClasses.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
                {tx('Không có lớp học nào khớp từ khóa.', 'No classes match your filter.')}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                {filteredClasses.map((pc) => {
                  const code = derivePrivateClassCode(pc);
                  const subjName = localizeSubjectName(
                    pc.subject ?? 'toan',
                    getSubjectMeta(pc.subject ?? 'toan').name,
                    language,
                  );
                  const membersCount = classJoinRequests.filter(
                    (r) => r.classId === pc.id && r.status === 'approved',
                  ).length;
                  const pendingCount = classJoinRequests.filter(
                    (r) => r.classId === pc.id && r.status === 'pending',
                  ).length;
                  const matsCount = classMaterials.filter((m) => m.classId === pc.id).length;
                  const asgCount = classAssignments.filter((a) => a.classId === pc.id).length;
                  const exCount = exams.filter((ex) => ex.privateClassId === pc.id).length;
                  const isEditing = editingClassId === pc.id;
                  const isDel = confirmDeleteClassId === pc.id;

                  return (
                    <article
                      key={pc.id}
                      className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 transition-colors hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex min-w-0 items-start gap-3">
                            <ClassAvatar
                              classId={pc.id}
                              className={pc.name}
                              avatarUrl={pc.avatarUrl}
                              size="md"
                            />
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                                <span className="font-semibold text-slate-800 dark:text-slate-200">
                                  {subjName}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span>{localizeGradeText(formatGradeLabel(pc.grade), language)}</span>
                                <span aria-hidden="true">·</span>
                                <span className="inline-flex items-center gap-1 font-mono font-bold text-blue-700 tabular-nums dark:text-blue-400">
                                  {code}
                                </span>
                              </div>
                              <h3 className="mt-0.5 truncate font-display text-sm font-bold text-slate-900 dark:text-slate-50">
                                {pc.name}
                              </h3>
                              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                                {tx('Phụ trách:', 'Teacher:')}{' '}
                                <strong className="text-slate-700 dark:text-slate-200">
                                  {pc.ownerTeacherName}
                                </strong>
                                <span className="mx-1.5 text-slate-300 dark:text-slate-700">·</span>
                                <span className="inline-flex items-center gap-1">
                                  {pc.requireApproval !== false ? (
                                    <>
                                      <Lock className="h-3 w-3 text-amber-600 dark:text-amber-400" />
                                      <span>{tx('Cần duyệt', 'Approval on')}</span>
                                    </>
                                  ) : (
                                    <>
                                      <Unlock className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                                      <span>{tx('Tự động vào', 'Auto-join')}</span>
                                    </>
                                  )}
                                </span>
                              </p>
                            </div>
                          </div>
                        </div>

                        {pc.description && (
                          <p className="mt-2.5 line-clamp-2 text-xs text-slate-600 dark:text-slate-400">
                            {pc.description}
                          </p>
                        )}

                        <p className="mt-3 font-mono text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                          {membersCount} {tx('học sinh', 'students')} · {exCount} {tx('đề', 'exams')} ·{' '}
                          {matsCount} {tx('tài liệu', 'materials')} · {asgCount}{' '}
                          {tx('bài tập', 'assignments')}
                          {pendingCount > 0 && (
                            <span className="font-semibold text-amber-600 dark:text-amber-400">
                              {' '}
                              · {pendingCount} {tx('chờ duyệt', 'pending')}
                            </span>
                          )}
                        </p>
                      </div>

                      <AnimatePresence>
                        {isEditing && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ duration: 0.18 }}
                            className="overflow-hidden"
                          >
                            <div className="mt-3 grid grid-cols-1 gap-2.5 rounded-lg border border-slate-200 bg-slate-50 p-3 sm:grid-cols-2 dark:border-slate-700 dark:bg-slate-950/60">
                              <div>
                                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                                  {tx('Tên lớp', 'Class name')}
                                </label>
                                <input
                                  type="text"
                                  value={editClassName}
                                  onChange={(e) => setEditClassName(e.target.value)}
                                  className="mt-1 h-8 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                                  {tx('Mã lớp', 'Code')}
                                </label>
                                <input
                                  type="text"
                                  maxLength={5}
                                  value={editClassCode}
                                  onChange={(e) => setEditClassCode(sanitizeClassCodeInput(e.target.value))}
                                  className="mt-1 h-8 w-full rounded-md border border-slate-300 bg-white px-2.5 font-mono text-xs uppercase text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                                  {tx('Môn học', 'Subject')}
                                </label>
                                <SubjectSearchSelect
                                  compact
                                  value={editClassSubject}
                                  onChange={(val) => setEditClassSubject(val)}
                                  currentUser={currentUser}
                                  className="mt-1"
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                                  {tx('Khối', 'Grade')}
                                </label>
                                <GradeInputControl
                                  compact
                                  value={editClassGrade}
                                  onChange={(g) => setEditClassGrade(g)}
                                  className="mt-1"
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                                  {tx('Giáo viên phụ trách', 'Owner')}
                                </label>
                                <select
                                  value={editClassOwnerId}
                                  onChange={(e) => setEditClassOwnerId(e.target.value)}
                                  className="mt-1 h-8 w-full rounded-md border border-slate-300 bg-white px-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                                >
                                  {staffAccounts.map((acc) => (
                                    <option key={acc.id} value={acc.id}>
                                      {acc.fullName}
                                    </option>
                                  ))}
                                </select>
                              </div>
                              <div className="flex items-end">
                                <label className="flex h-8 w-full cursor-pointer items-center justify-between gap-2 rounded-md border border-slate-300 bg-white px-2.5 text-[11px] font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
                                  <span>{tx('Duyệt khi vào lớp', 'Require approval')}</span>
                                  <input
                                    type="checkbox"
                                    checked={editClassRequireApproval}
                                    onChange={(e) => setEditClassRequireApproval(e.target.checked)}
                                    className="h-3.5 w-3.5 rounded text-blue-700"
                                  />
                                </label>
                              </div>
                              <div className="sm:col-span-2">
                                <input
                                  type="text"
                                  value={editClassDesc}
                                  onChange={(e) => setEditClassDesc(e.target.value)}
                                  placeholder={tx('Mô tả lớp học...', 'Description...')}
                                  className="h-8 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                                />
                              </div>
                              <div className="flex justify-end gap-2 sm:col-span-2">
                                <button
                                  type="button"
                                  onClick={() => setEditingClassId(null)}
                                  className="cursor-pointer rounded-md border border-slate-300 px-3 py-1 text-[11px] font-semibold text-slate-600 dark:border-slate-700 dark:text-slate-300"
                                >
                                  {tx('Hủy', 'Cancel')}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleSaveEditClass(pc)}
                                  className="cursor-pointer rounded-md bg-blue-700 px-3 py-1 text-[11px] font-semibold text-white hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500"
                                >
                                  {tx('Lưu thay đổi', 'Save')}
                                </button>
                              </div>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {onEnterClass && (
                            <button
                              type="button"
                              onClick={() => onEnterClass(pc.id)}
                              className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                              <span>{tx('Vào quản lý lớp', 'Open Classroom')}</span>
                            </button>
                          )}
                          {onUpdatePrivateClass && (
                            <button
                              type="button"
                              onClick={() =>
                                isEditing ? setEditingClassId(null) : startEditClass(pc)
                              }
                              className="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                              <span>{tx('Sửa', 'Edit')}</span>
                            </button>
                          )}
                        </div>

                        {onDeletePrivateClass &&
                          (isDel ? (
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  onDeletePrivateClass(pc.id);
                                  setConfirmDeleteClassId(null);
                                  setFeedback({
                                    type: 'ok',
                                    msg: tx(
                                      `Đã xóa lớp "${pc.name}".`,
                                      `Deleted class "${pc.name}".`,
                                    ),
                                  });
                                }}
                                className="cursor-pointer rounded-lg bg-red-600 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-red-700"
                              >
                                {tx('Xác nhận xóa', 'Confirm')}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteClassId(null)}
                                className="cursor-pointer rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 dark:border-slate-700 dark:text-slate-300"
                              >
                                {tx('Hủy', 'Cancel')}
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteClassId(pc.id)}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 dark:border-red-900/60 dark:text-red-400 dark:hover:bg-red-950/40"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span>{tx('Xóa lớp', 'Delete')}</span>
                            </button>
                          ))}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </motion.div>
        )}

        {subTab === 'requests' && (
          <motion.div
            key="sub-requests"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            className="space-y-4"
          >
            <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 lg:flex-row lg:items-center dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={reqSearch}
                    onChange={(e) => setReqSearch(e.target.value)}
                    placeholder={tx('Tìm học sinh, SBD, email, mã lớp...', 'Search student, ID, code...')}
                    className="h-9 w-56 rounded-lg border border-slate-300 bg-white pr-3 pl-8 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
                <select
                  aria-label={tx('Lọc theo lớp', 'Filter by class')}
                  value={reqClassFilter}
                  onChange={(e) => setReqClassFilter(e.target.value)}
                  className="h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                >
                  <option value="all">{tx('Tất cả lớp học', 'All classes')}</option>
                  {privateClasses.map((pc) => (
                    <option key={pc.id} value={pc.id}>
                      {pc.name} ({derivePrivateClassCode(pc)})
                    </option>
                  ))}
                </select>
              </div>

              <div className="inline-flex flex-wrap rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
                {(
                  [
                    { id: 'all', label: tx('Tất cả', 'All') },
                    { id: 'pending', label: `${tx('Chờ duyệt', 'Pending')} (${pendingReqCount})` },
                    { id: 'approved', label: `${tx('Đã vào lớp', 'Approved')} (${approvedReqCount})` },
                    { id: 'rejected', label: tx('Từ chối', 'Rejected') },
                  ] as const
                ).map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setReqStatusFilter(st.id)}
                    className={`cursor-pointer whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                      reqStatusFilter === st.id
                        ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-50'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
              {filteredRequests.length === 0 ? (
                <div className="p-10 text-center text-xs text-slate-500 dark:text-slate-400">
                  {tx('Không có bản ghi yêu cầu / thành viên phù hợp.', 'No matching requests or members.')}
                </div>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredRequests.map((req) => {
                    const cls = classMap.get(req.classId);
                    const memberKey = `${req.classId}__${req.studentUserId}`;
                    const isConfirmRemove = confirmRemoveMemberKey === memberKey;
                    return (
                      <div
                        key={req.id}
                        className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-xs hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                              {req.studentName}
                            </span>
                            {req.studentSbd && (
                              <span className="font-mono text-[11px] font-semibold text-slate-500 tabular-nums dark:text-slate-400">
                                {tx('SBD', 'ID')} {req.studentSbd}
                              </span>
                            )}
                            <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                              ·
                            </span>
                            <span className="font-semibold text-blue-700 dark:text-blue-400">
                              {cls?.name ?? req.classId} ({req.classCode})
                            </span>
                            <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                              ·
                            </span>
                            <span
                              className={`font-semibold ${
                                req.status === 'approved'
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : req.status === 'pending'
                                    ? 'text-amber-700 dark:text-amber-400'
                                    : 'text-red-600 dark:text-red-400'
                              }`}
                            >
                              {req.status === 'approved'
                                ? tx('Đã tham gia', 'Approved')
                                : req.status === 'pending'
                                  ? tx('Chờ duyệt', 'Pending')
                                  : tx('Đã từ chối', 'Rejected')}
                            </span>
                          </div>
                          {req.studentEmail && (
                            <p className="mt-0.5 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                              {req.studentEmail}
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {req.status === 'pending' && onReviewJoinRequest && (
                            <>
                              <button
                                type="button"
                                onClick={() => onReviewJoinRequest(req.id, 'approved')}
                                className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-blue-700 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500"
                              >
                                <UserCheck className="h-3.5 w-3.5" />
                                <span>{tx('Duyệt', 'Approve')}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => onReviewJoinRequest(req.id, 'rejected')}
                                className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-red-50 hover:text-red-700 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-red-950/40 dark:hover:text-red-300"
                              >
                                <UserX className="h-3.5 w-3.5" />
                                <span>{tx('Từ chối', 'Reject')}</span>
                              </button>
                            </>
                          )}

                          {req.status === 'approved' &&
                            onRemoveClassMember &&
                            (isConfirmRemove ? (
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    onRemoveClassMember(req.classId, req.studentUserId);
                                    setConfirmRemoveMemberKey(null);
                                  }}
                                  className="cursor-pointer rounded-md bg-red-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-red-700"
                                >
                                  {tx('Xác nhận xóa', 'Confirm')}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmRemoveMemberKey(null)}
                                  className="cursor-pointer rounded-md border border-slate-300 px-2 py-1 text-[11px] font-semibold text-slate-600 dark:border-slate-700 dark:text-slate-300"
                                >
                                  {tx('Hủy', 'Cancel')}
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmRemoveMemberKey(memberKey)}
                                className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1.5 text-[11px] font-semibold text-red-600 hover:bg-red-50 dark:border-red-900/60 dark:text-red-400 dark:hover:bg-red-950/40"
                              >
                                <Trash2 className="h-3 w-3" />
                                <span>{tx('Mời rời lớp', 'Remove')}</span>
                              </button>
                            ))}

                          {req.status === 'rejected' && onReviewJoinRequest && (
                            <button
                              type="button"
                              onClick={() => onReviewJoinRequest(req.id, 'approved')}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] font-semibold text-blue-700 hover:bg-blue-50 dark:border-slate-700 dark:text-blue-400 dark:hover:bg-blue-950/40"
                            >
                              <Check className="h-3.5 w-3.5" />
                              <span>{tx('Duyệt lại', 'Re-approve')}</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </motion.div>
        )}

        {subTab === 'feed' && (
          <motion.div
            key="sub-feed"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            className="space-y-4"
          >
            <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={feedSearch}
                    onChange={(e) => setFeedSearch(e.target.value)}
                    placeholder={tx('Tìm tiêu đề, nội dung bảng tin...', 'Search feed title or body...')}
                    className="h-9 w-56 rounded-lg border border-slate-300 bg-white pr-3 pl-8 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
                <select
                  aria-label={tx('Lọc bảng tin theo lớp', 'Filter feed by class')}
                  value={feedClassFilter}
                  onChange={(e) => setFeedClassFilter(e.target.value)}
                  className="h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                >
                  <option value="all">{tx('Tất cả lớp học', 'All classes')}</option>
                  {privateClasses.map((pc) => (
                    <option key={pc.id} value={pc.id}>
                      {pc.name}
                    </option>
                  ))}
                </select>
              </div>

              {onAddClassFeedPost && privateClasses.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setShowCreatePost((v) => !v);
                    if (!postClassId && privateClasses[0]) setPostClassId(privateClasses[0].id);
                  }}
                  className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>
                    {showCreatePost
                      ? tx('Ẩn trình đăng tin', 'Hide Composer')
                      : tx('Đăng thông báo lớp', 'Post Announcement')}
                  </span>
                </button>
              )}
            </div>

            <AnimatePresence>
              {showCreatePost && (
                <motion.form
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.18 }}
                  onSubmit={handleCreatePost}
                  className="space-y-3 rounded-xl border border-blue-200 bg-white p-5 dark:border-blue-900/60 dark:bg-slate-900"
                >
                  <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-50">
                    {tx('Đăng thông báo tới bảng tin lớp học', 'Publish Class Announcement')}
                  </h3>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                        {tx('Chọn lớp nhận tin', 'Target class')}
                      </label>
                      <select
                        value={postClassId || privateClasses[0]?.id || ''}
                        onChange={(e) => setPostClassId(e.target.value)}
                        className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                      >
                        {privateClasses.map((pc) => (
                          <option key={pc.id} value={pc.id}>
                            {pc.name} ({derivePrivateClassCode(pc)})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="flex items-end">
                      <label className="flex h-9 w-full cursor-pointer items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-200">
                        <span>{tx('Ghim lên đầu bảng tin', 'Pin to top')}</span>
                        <input
                          type="checkbox"
                          checked={postPinned}
                          onChange={(e) => setPostPinned(e.target.checked)}
                          className="h-4 w-4 rounded text-blue-700"
                        />
                      </label>
                    </div>
                    <div className="sm:col-span-2">
                      <input
                        type="text"
                        required
                        value={postTitle}
                        onChange={(e) => setPostTitle(e.target.value)}
                        placeholder={tx('Tiêu đề thông báo...', 'Announcement title...')}
                        className="h-9 w-full rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <textarea
                        rows={3}
                        value={postContent}
                        onChange={(e) => setPostContent(e.target.value)}
                        placeholder={tx('Nội dung chi tiết...', 'Details...')}
                        className="w-full rounded-lg border border-slate-300 bg-white p-3 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowCreatePost(false)}
                      className="cursor-pointer rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:text-slate-300"
                    >
                      {tx('Hủy', 'Cancel')}
                    </button>
                    <button
                      type="submit"
                      className="cursor-pointer rounded-lg bg-blue-700 px-4 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500"
                    >
                      {tx('Đăng tin', 'Publish')}
                    </button>
                  </div>
                </motion.form>
              )}
            </AnimatePresence>

            <div className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
              {filteredFeedPosts.length === 0 ? (
                <div className="p-10 text-center text-xs text-slate-500 dark:text-slate-400">
                  {tx('Chưa có bài viết nào trên bảng tin lớp.', 'No class feed posts yet.')}
                </div>
              ) : (
                filteredFeedPosts.map((post) => {
                  const cls = classMap.get(post.classId);
                  const isEdit = editingPostId === post.id;
                  const isDel = confirmDeletePostId === post.id;
                  const totalReactions = Object.values(post.reactions ?? {}).reduce(
                    (sum, list) => sum + (list?.length ?? 0),
                    0,
                  );

                  return (
                    <div key={post.id} className="p-4 text-xs">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                            {post.pinned && (
                              <span className="inline-flex items-center gap-1 font-semibold text-blue-700 dark:text-blue-400">
                                <Pin className="h-3 w-3" />
                                {tx('Đã ghim', 'Pinned')}
                              </span>
                            )}
                            {post.pinned && <span aria-hidden="true">·</span>}
                            <span className="font-semibold text-slate-800 dark:text-slate-200">
                              {cls?.name ?? post.classId}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{post.ownerTeacherName}</span>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">
                              {new Date(post.createdAt).toLocaleDateString(
                                language === 'en' ? 'en-GB' : 'vi-VN',
                              )}
                            </span>
                            {totalReactions > 0 && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono tabular-nums">
                                  {totalReactions} {tx('tương tác', 'reactions')}
                                </span>
                              </>
                            )}
                          </div>
                          <h4 className="mt-1 font-display text-sm font-bold text-slate-900 dark:text-slate-50">
                            {post.title}
                          </h4>
                          {post.content && (
                            <p className="mt-1 whitespace-pre-line text-slate-600 dark:text-slate-300">
                              {post.content}
                            </p>
                          )}
                        </div>

                        <div className="flex shrink-0 items-center gap-1.5">
                          {onUpdateClassFeedPost && (
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateClassFeedPost({ ...post, pinned: !post.pinned })
                              }
                              className={`inline-flex cursor-pointer items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-semibold ${
                                post.pinned
                                  ? 'border-blue-300 bg-blue-50 text-blue-700 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-300'
                                  : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                              }`}
                            >
                              <Pin className="h-3 w-3" />
                              <span>{post.pinned ? tx('Bỏ ghim', 'Unpin') : tx('Ghim', 'Pin')}</span>
                            </button>
                          )}
                          {onUpdateClassFeedPost && (
                            <button
                              type="button"
                              onClick={() => {
                                if (isEdit) {
                                  setEditingPostId(null);
                                } else {
                                  setEditingPostId(post.id);
                                  setEditPostTitle(post.title);
                                  setEditPostContent(post.content);
                                }
                              }}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                            >
                              <Edit3 className="h-3 w-3" />
                              <span>{tx('Sửa', 'Edit')}</span>
                            </button>
                          )}
                          {onDeleteClassFeedPost &&
                            (isDel ? (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    onDeleteClassFeedPost(post.id);
                                    setConfirmDeletePostId(null);
                                  }}
                                  className="cursor-pointer rounded-md bg-red-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-red-700"
                                >
                                  {tx('Xác nhận', 'Confirm')}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeletePostId(null)}
                                  className="cursor-pointer rounded-md border border-slate-300 px-2 py-1 text-[11px] font-semibold text-slate-600 dark:border-slate-700 dark:text-slate-300"
                                >
                                  {tx('Hủy', 'Cancel')}
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                aria-label={tx(`Xóa bài ${post.title}`, `Delete post ${post.title}`)}
                                onClick={() => setConfirmDeletePostId(post.id)}
                                className="cursor-pointer rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            ))}
                        </div>
                      </div>

                      {isEdit && onUpdateClassFeedPost && (
                        <div className="mt-3 space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-950/60">
                          <input
                            type="text"
                            value={editPostTitle}
                            onChange={(e) => setEditPostTitle(e.target.value)}
                            className="h-8 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                          />
                          <textarea
                            rows={2}
                            value={editPostContent}
                            onChange={(e) => setEditPostContent(e.target.value)}
                            className="w-full rounded-md border border-slate-300 bg-white p-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                          />
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setEditingPostId(null)}
                              className="cursor-pointer rounded border border-slate-300 px-2.5 py-1 text-[11px] font-semibold text-slate-600 dark:border-slate-700 dark:text-slate-300"
                            >
                              {tx('Hủy', 'Cancel')}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (!editPostTitle.trim()) return;
                                onUpdateClassFeedPost({
                                  ...post,
                                  title: editPostTitle.trim(),
                                  content: editPostContent.trim(),
                                  updatedAt: new Date().toISOString(),
                                });
                                setEditingPostId(null);
                              }}
                              className="cursor-pointer rounded bg-blue-700 px-3 py-1 text-[11px] font-semibold text-white hover:bg-blue-800 dark:bg-blue-600"
                            >
                              {tx('Lưu', 'Save')}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </motion.div>
        )}

        {subTab === 'resources' && (
          <motion.div
            key="sub-resources"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            className="space-y-4"
          >
            <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 lg:flex-row lg:items-center dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={resourceSearch}
                    onChange={(e) => setResourceSearch(e.target.value)}
                    placeholder={tx('Tìm tài liệu, bài tập, học sinh...', 'Search materials, assignments...')}
                    className="h-9 w-56 rounded-lg border border-slate-300 bg-white pr-3 pl-8 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
                <select
                  aria-label={tx('Lọc theo lớp', 'Filter by class')}
                  value={resourceClassFilter}
                  onChange={(e) => setResourceClassFilter(e.target.value)}
                  className="h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                >
                  <option value="all">{tx('Tất cả lớp học', 'All classes')}</option>
                  {privateClasses.map((pc) => (
                    <option key={pc.id} value={pc.id}>
                      {pc.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="inline-flex flex-wrap rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
                {(
                  [
                    {
                      id: 'materials',
                      label: `${tx('Tài liệu', 'Materials')} (${classMaterials.length})`,
                    },
                    {
                      id: 'assignments',
                      label: `${tx('Bài tập giao', 'Assignments')} (${classAssignments.length})`,
                    },
                    {
                      id: 'submissions',
                      label: `${tx('Bài làm HS', 'Submissions')} (${assignmentSubmissions.length})`,
                    },
                  ] as const
                ).map((k) => (
                  <button
                    key={k.id}
                    type="button"
                    onClick={() => {
                      setResourceKind(k.id);
                      setConfirmDeleteResourceId(null);
                    }}
                    className={`cursor-pointer whitespace-nowrap rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
                      resourceKind === k.id
                        ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-50'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                    }`}
                  >
                    {k.label}
                  </button>
                ))}
              </div>
            </div>

            {resourceKind === 'materials' && (
              <div className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
                {filteredMaterials.length === 0 ? (
                  <div className="p-10 text-center text-xs text-slate-500 dark:text-slate-400">
                    {tx('Không có tài liệu lớp học nào.', 'No class materials found.')}
                  </div>
                ) : (
                  filteredMaterials.map((mat) => {
                    const cls = classMap.get(mat.classId);
                    const isDel = confirmDeleteResourceId === mat.id;
                    return (
                      <div
                        key={mat.id}
                        className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-xs hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <FileText className="h-4 w-4 shrink-0 text-blue-700 dark:text-blue-400" />
                            <span className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                              {mat.title}
                            </span>
                            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                              · {cls?.name ?? mat.classId} · {mat.ownerTeacherName}
                            </span>
                          </div>
                          <p className="mt-0.5 line-clamp-1 text-[11px] text-slate-500 dark:text-slate-400">
                            {mat.attachmentName
                              ? `${mat.attachmentName}${mat.attachmentSize ? ` (${formatMaterialFileSize(mat.attachmentSize)})` : ''}`
                              : mat.summary || tx('Tài liệu văn bản', 'Text material')}
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setPreviewMaterial(mat)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                          >
                            <span>{tx('Xem', 'View')}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (mat.attachmentDataUrl && mat.attachmentName) {
                                downloadAttachedDocumentFile({
                                  name: mat.attachmentName,
                                  mimeType: mat.attachmentMimeType ?? 'application/octet-stream',
                                  size: mat.attachmentSize ?? 0,
                                  dataUrl: mat.attachmentDataUrl,
                                });
                              } else {
                                downloadClassMaterialTxt(mat);
                              }
                            }}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-blue-700 hover:bg-blue-50 dark:border-slate-700 dark:text-blue-400 dark:hover:bg-blue-950/40"
                          >
                            <Download className="h-3 w-3" />
                            <span>{tx('Tải', 'Download')}</span>
                          </button>
                          {onDeleteClassMaterial &&
                            (isDel ? (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    onDeleteClassMaterial(mat.id);
                                    setConfirmDeleteResourceId(null);
                                  }}
                                  className="cursor-pointer rounded bg-red-600 px-2 py-1 text-[11px] font-semibold text-white"
                                >
                                  {tx('Xác nhận', 'Confirm')}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteResourceId(null)}
                                  className="cursor-pointer rounded border border-slate-300 px-2 py-1 text-[11px] text-slate-600 dark:border-slate-700 dark:text-slate-300"
                                >
                                  {tx('Hủy', 'Cancel')}
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                aria-label={tx(`Xóa tài liệu ${mat.title}`, `Delete material ${mat.title}`)}
                                onClick={() => setConfirmDeleteResourceId(mat.id)}
                                className="cursor-pointer rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            ))}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {resourceKind === 'assignments' && (
              <div className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
                {filteredAssignments.length === 0 ? (
                  <div className="p-10 text-center text-xs text-slate-500 dark:text-slate-400">
                    {tx('Không có bài tập lớp học nào.', 'No class assignments found.')}
                  </div>
                ) : (
                  filteredAssignments.map((asg) => {
                    const cls = classMap.get(asg.classId);
                    const subCount = assignmentSubmissions.filter(
                      (s) => s.assignmentId === asg.id,
                    ).length;
                    const qCount = asg.questions?.length ?? asg.questionCount ?? 0;
                    const isDel = confirmDeleteResourceId === asg.id;

                    return (
                      <div
                        key={asg.id}
                        className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-xs hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                            {asg.title}
                          </p>
                          <p className="mt-0.5 font-mono text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                            {cls?.name ?? asg.classId} · {asg.ownerTeacherName} ·{' '}
                            {qCount} {tx('câu', 'qs')} · {asg.estimatedMinutes} {tx('phút', 'min')} ·{' '}
                            {tx('Hạn', 'Due')}: {asg.dueDateLabel} · {subCount} {tx('bài nộp', 'subs')}
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5">
                          {cls && onEnterClass && (
                            <button
                              type="button"
                              onClick={() => onEnterClass(cls.id)}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-blue-700 hover:bg-blue-50 dark:border-slate-700 dark:text-blue-400 dark:hover:bg-blue-950/40"
                            >
                              <ExternalLink className="h-3 w-3" />
                              <span>{tx('Mở lớp', 'Open class')}</span>
                            </button>
                          )}
                          {onDeleteClassAssignment &&
                            (isDel ? (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    onDeleteClassAssignment(asg.id);
                                    setConfirmDeleteResourceId(null);
                                  }}
                                  className="cursor-pointer rounded bg-red-600 px-2 py-1 text-[11px] font-semibold text-white"
                                >
                                  {tx('Xác nhận', 'Confirm')}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteResourceId(null)}
                                  className="cursor-pointer rounded border border-slate-300 px-2 py-1 text-[11px] text-slate-600 dark:border-slate-700 dark:text-slate-300"
                                >
                                  {tx('Hủy', 'Cancel')}
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                aria-label={tx(`Xóa bài tập ${asg.title}`, `Delete assignment ${asg.title}`)}
                                onClick={() => setConfirmDeleteResourceId(asg.id)}
                                className="cursor-pointer rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            ))}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {resourceKind === 'submissions' && (
              <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
                {filteredAssignmentSubs.length === 0 ? (
                  <div className="p-10 text-center text-xs text-slate-500 dark:text-slate-400">
                    {tx('Chưa có bài nộp bài tập nào.', 'No assignment submissions yet.')}
                  </div>
                ) : (
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50/80 font-semibold text-slate-600 dark:border-slate-800 dark:bg-slate-800/70 dark:text-slate-300">
                        <th className="px-4 py-3">{tx('Học sinh', 'Student')}</th>
                        <th className="px-4 py-3">{tx('Lớp học', 'Class')}</th>
                        <th className="px-4 py-3">{tx('Bài tập', 'Assignment')}</th>
                        <th className="px-4 py-3 text-right">{tx('Kết quả', 'Result')}</th>
                        <th className="px-4 py-3 text-right">{tx('Điểm', 'Score')}</th>
                        <th className="px-4 py-3 text-right">{tx('Thao tác', 'Actions')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {filteredAssignmentSubs.map((sub) => {
                        const cls = classMap.get(sub.classId);
                        const asg = assignmentMap.get(sub.assignmentId);
                        const isDel = confirmDeleteResourceId === sub.id;
                        return (
                          <tr key={sub.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                            <td className="px-4 py-3 font-semibold text-slate-900 dark:text-slate-100">
                              {sub.studentName}
                              {sub.studentSbd && (
                                <span className="ml-1.5 font-mono text-[11px] font-normal text-slate-500">
                                  ({sub.studentSbd})
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                              {cls?.name ?? sub.classId}
                            </td>
                            <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                              {asg?.title ?? sub.assignmentId}
                            </td>
                            <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                              {sub.correctCount}/{sub.totalQuestions}
                            </td>
                            <td className="px-4 py-3 text-right font-mono font-bold tabular-nums text-blue-700 dark:text-blue-400">
                              {formatScoreVi(sub.score10)}
                            </td>
                            <td className="px-4 py-3 text-right">
                              {onDeleteAssignmentSubmission &&
                                (isDel ? (
                                  <div className="inline-flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        onDeleteAssignmentSubmission(sub.id);
                                        setConfirmDeleteResourceId(null);
                                      }}
                                      className="cursor-pointer rounded bg-red-600 px-2 py-1 text-[11px] font-semibold text-white"
                                    >
                                      {tx('Xóa', 'Delete')}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteResourceId(null)}
                                      className="cursor-pointer rounded border border-slate-300 px-2 py-1 text-[11px] text-slate-600 dark:border-slate-700 dark:text-slate-300"
                                    >
                                      {tx('Hủy', 'Cancel')}
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    aria-label={tx(`Xóa bài làm ${sub.studentName}`, `Delete submission ${sub.studentName}`)}
                                    onClick={() => setConfirmDeleteResourceId(sub.id)}
                                    className="cursor-pointer rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                ))}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            )}
          </motion.div>
        )}

        {subTab === 'schedule' && (
          <motion.div
            key="sub-schedule"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-50">
                  {tx('Thời khóa biểu tất cả lớp học', 'System-wide Class Schedule')}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {tx(
                    'Admin có thể thêm, sửa hoặc xóa lịch học của bất kỳ lớp nào theo từng tuần.',
                    'Admins can add, edit, or delete schedule slots for any class week by week.',
                  )}
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-blue-700 tabular-nums dark:text-blue-400">
                <Users className="h-3.5 w-3.5" />
                {privateClasses.length} {tx('lớp', 'classes')} · {classSchedules.length}{' '}
                {tx('buổi học', 'slots')}
              </span>
            </div>

            <WeeklyCalendarSchedule
              slots={classSchedules}
              classes={privateClasses}
              canEdit
              currentUser={currentUser}
              onAddSlot={onAddScheduleSlot}
              onUpdateSlot={onUpdateScheduleSlot}
              onDeleteSlot={onDeleteScheduleSlot}
              emptyNotice={tx(
                "Chưa có lịch học nào. Bấm '+ Thêm lịch' trên từng ngày để tạo buổi học mới.",
                "No schedule slots yet. Click '+ Add slot' on any day to create one.",
              )}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Material Preview Modal */}
      {previewMaterial && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          onClick={() => setPreviewMaterial(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-900"
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-blue-700 dark:text-blue-400">
                  {classMap.get(previewMaterial.classId)?.name ?? previewMaterial.classId} ·{' '}
                  {previewMaterial.ownerTeacherName}
                </p>
                <h3 className="truncate font-display text-base font-bold text-slate-900 dark:text-slate-50">
                  {previewMaterial.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewMaterial(null)}
                aria-label={tx('Đóng xem tài liệu', 'Close material preview')}
                className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 space-y-4 overflow-y-auto p-6 text-xs">
              {previewMaterial.summary && (
                <p className="font-medium text-slate-700 dark:text-slate-300">
                  {previewMaterial.summary}
                </p>
              )}
              {previewMaterial.keyPoints.length > 0 && (
                <ul className="space-y-1 rounded-xl border border-slate-200 bg-slate-50 p-4 text-slate-700 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-300">
                  {previewMaterial.keyPoints.map((kp, i) => (
                    <li key={i}>• {kp}</li>
                  ))}
                </ul>
              )}
              {previewMaterial.contentText && (
                <pre className="whitespace-pre-wrap rounded-xl border border-slate-200 bg-slate-50 p-4 font-sans leading-relaxed text-slate-800 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-200">
                  {previewMaterial.contentText}
                </pre>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
