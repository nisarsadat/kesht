import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button, Card, Field, Screen } from '../components/ui';
import { notify } from '../components/toasts';
import { store } from '../data/store';
import { useApp, useBundle } from '../state/app-state';
import './priority.css';

const PRIORITY_PASSWORD = '12345678';

type PriorityCopy = {
  title: string;
  description: string;
  rules: string[];
  choose: string;
  passwordTitle: string;
  passwordDescription: string;
  passwordLabel: string;
  continue: string;
  wrongPassword: string;
  ownerOnly: string;
  chooseNamesTitle: string;
  chooseNamesDescription: string;
  save: string;
  saved: string;
  saveFailed: string;
  selected: string;
  noMembers: string;
  back: string;
  reset: string;
  resetDone: string;
  sequenceInfo: string;
};

function copy(language: 'fa' | 'en'): PriorityCopy {
  if (language === 'fa') {
    return {
      title: 'کشت و قرعه',
      description: 'کشت یک جمع ماهانه است. هر عضو سهم خود را می‌پردازد و هر ماه یک نفر همه پول را می‌گیرد.',
      rules: [
        'هر ماه، قرعه یک نفر را انتخاب می‌کند که هنوز پول نگرفته است.',
        'انتخاب به صورت تصادفی انجام می‌شود.',
        'کسانی که پول را گرفته‌اند دیگر برنده نمی‌شوند و تا پایان دوره هر ماه سهم خود را می‌پردازند.',
      ],
      choose: 'انتخاب اعضا',
      passwordTitle: 'تأیید رمز عبور',
      passwordDescription: 'برای ادامه، رمز عبور مدیریت اولویت را وارد کنید.',
      passwordLabel: 'رمز عبور',
      continue: 'ادامه',
      wrongPassword: 'رمز عبور نادرست است.',
      ownerOnly: 'فقط مالک کشت اجازه تغییر تنظیمات اولویت را دارد.',
      chooseNamesTitle: 'انتخاب اعضای دارای اولویت',
      chooseNamesDescription: 'اعضایی را انتخاب کنید که در صورت واجد شرایط بودن، در قرعه‌کشی اولویت داشته باشند.',
      save: 'ذخیره تنظیمات',
      saved: 'تنظیمات اولویت ذخیره شد.',
      saveFailed: 'ذخیره تنظیمات انجام نشد. دوباره تلاش کنید.',
      selected: 'اولویت دارد',
      noMembers: 'هنوز عضوی در این کشت وجود ندارد.',
      back: 'بازگشت',
      reset: 'پاک‌کردن تمام تنظیمات',
      resetDone: 'تمام تنظیمات اولویت پاک شد.',
      sequenceInfo: 'نام همه اعضای واجد شرایط روی گردونه می‌ماند. اولویت فقط در قرعه‌های اول اعمال می‌شود: اگر یک، سه یا چهار نفر انتخاب کنید، همان تعداد قرعه اول از میان همان افراد و به ترتیب تصادفی انتخاب می‌شود. با چرخیدن گردونه، نوبت اولویت همان عضو تمام می‌شود؛ حتی اگر پول پرداخت نشده باشد. پس از آن، قرعه‌کشی عادی میان اعضای واجد شرایط باقی‌مانده انجام می‌شود.',
    };
  }
  return {
    title: 'Kesht and spin',
    description: 'Kesht is a monthly group. Every member pays a share, and each month one person receives the pot.',
    rules: [
      'Each month, the spin chooses one person who has not received yet.',
      'The choice is random.',
      'Anyone who already received cannot win again, and still pays each month until the period ends.',
    ],
    choose: 'Choose members',
    passwordTitle: 'Password confirmation',
    passwordDescription: 'Enter the priority-management password to continue.',
    passwordLabel: 'Password',
    continue: 'Continue',
    wrongPassword: 'The password is incorrect.',
    ownerOnly: 'Only the Kesht owner can change priority settings.',
    chooseNamesTitle: 'Choose priority members',
    chooseNamesDescription: 'Select the members who should receive priority whenever they are eligible.',
    save: 'Save settings',
    saved: 'Priority settings saved.',
    saveFailed: 'Could not save the settings. Please try again.',
    selected: 'Has priority',
    noMembers: 'There are no members in this Kesht yet.',
    back: 'Back',
    reset: 'Reset all settings',
    resetDone: 'All priority settings have been reset.',
    sequenceInfo: 'Every eligible name stays on the wheel. Priority applies only to the first spins: if you select one, three, or four people, those first spins are drawn from the selected members in random order. The priority turn ends as soon as the wheel lands, even if the month is not paid yet. After that, the draw continues randomly among the remaining eligible members.',
  };
}

export function PriorityDetailsPage() {
  const { id = '' } = useParams<{ id: string }>();
  const { language } = useApp();
  const text = copy(language);

  return (
    <Screen
      title={text.title}
      backTo={`/k/${id}`}
      footer={<Button label={text.choose} to={`/k/${id}/priority/password`} />}
    >
      <Card>
        <span className="priority-intro">{text.description}</span>
        <ul className="priority-rules">
          {text.rules.map((rule) => <li key={rule}>{rule}</li>)}
        </ul>
      </Card>
    </Screen>
  );
}

export function PriorityPasswordPage() {
  const { id = '' } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { language, canManage } = useApp();
  const text = copy(language);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  function submit(event: FormEvent): void {
    event.preventDefault();
    if (!canManage(id)) {
      setError(text.ownerOnly);
      return;
    }
    if (password !== PRIORITY_PASSWORD) {
      setError(text.wrongPassword);
      return;
    }
    navigate(`/k/${id}/priority/choose`);
  }

  if (!canManage(id)) {
    return (
      <Screen title={text.passwordTitle} backTo={`/k/${id}/priority`}>
        <p className="priority-error">{text.ownerOnly}</p>
      </Screen>
    );
  }

  return (
    <Screen
      title={text.passwordTitle}
      backTo={`/k/${id}/priority`}
      form={{ id: 'priority-password-form', onSubmit: submit }}
      footer={<Button label={text.continue} type="submit" />}
    >
      <Card>
        <p className="priority-intro">{text.passwordDescription}</p>
        <Field
          label={text.passwordLabel}
          value={password}
          onChange={(value) => { setPassword(value); setError(''); }}
          type="password"
          inputMode="numeric"
          autoFocus
          required
        />
        {error ? <p className="priority-error">{error}</p> : null}
      </Card>
    </Screen>
  );
}

export function PriorityChoosePage() {
  const { id = '' } = useParams<{ id: string }>();
  const bundle = useBundle(id);
  const navigate = useNavigate();
  const { language, canManage, revision } = useApp();
  const text = copy(language);
  const [selectedIds, setSelectedIds] = useState<string[]>(() => store.getSpinPriorityMemberIds(id));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setSelectedIds(store.getSpinPriorityMemberIds(id));
  }, [id, revision]);

  if (!bundle) return null;
  if (!canManage(id)) {
    return (
      <Screen title={text.chooseNamesTitle} backTo={`/k/${id}/priority`}>
        <p className="priority-error">{text.ownerOnly}</p>
      </Screen>
    );
  }

  function toggle(memberId: string): void {
    setSelectedIds((current) => current.includes(memberId)
      ? current.filter((value) => value !== memberId)
      : [...current, memberId]);
  }

  async function resetAll(): Promise<void> {
    setSaving(true);
    setError('');
    try {
      await store.setSpinPriorityMemberIds(id, []);
      setSelectedIds([]);
      notify(text.resetDone);
    } catch {
      setError(text.saveFailed);
    } finally {
      setSaving(false);
    }
  }

  async function save(): Promise<void> {
    setSaving(true);
    setError('');
    try {
      await store.setSpinPriorityMemberIds(id, selectedIds);
      notify(text.saved);
      navigate(`/k/${id}/spin`);
    } catch {
      setError(text.saveFailed);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Screen
      title={text.chooseNamesTitle}
      backTo={`/k/${id}/priority/password`}
      footer={<Button label={text.save} onClick={() => void save()} disabled={saving} />}
    >
      <p className="priority-intro">{text.chooseNamesDescription}</p>
      <Card><p className="priority-intro">{text.sequenceInfo}</p></Card>
      {bundle.members.length === 0 ? (
        <Card><span>{text.noMembers}</span></Card>
      ) : (
        <div className="priority-member-list">
          {bundle.members.map((member) => {
            const checked = selectedIds.includes(member.id);
            return (
              <button
                key={member.id}
                type="button"
                className={`priority-member${checked ? ' selected' : ''}`}
                role="checkbox"
                aria-checked={checked}
                onClick={() => toggle(member.id)}
              >
                <span className="priority-member-check" aria-hidden="true">{checked ? '✓' : ''}</span>
                <span className="priority-member-name">{member.name}</span>
                <span className="priority-member-state">{checked ? text.selected : ''}</span>
              </button>
            );
          })}
        </div>
      )}
      <Button label={text.reset} tone="danger" onClick={() => void resetAll()} disabled={saving} />
      {error ? <p className="priority-error">{error}</p> : null}
    </Screen>
  );
}
