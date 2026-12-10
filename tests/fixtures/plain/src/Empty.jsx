import { toast } from 'sonner';
export function Empty({ ok }) {
  const empty = { title: 'No projects yet', description: 'Projects you create will appear here.' };
  return (
    <div>
      <h3>{empty.title}</h3>
      <p>{ok ? 'You can easily create a new project by using the button below.' : 'Something went wrong'}</p>
      <button aria-label="Create a new project">Create project</button>
      <button onClick={() => toast.error('Oops! Invalid project name')}>Save</button>
    </div>
  );
}
