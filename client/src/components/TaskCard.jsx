import { CalendarDays, CircleAlert, GripVertical } from 'lucide-react';
import { formatDate, isOverdue, titleCase } from '../utils/format';

export default function TaskCard({ task, onStatusChange, onDelete }) {
  const overdue = isOverdue(task.dueDate, task.status);
  return (
    <article className="task-card">
      <div className="task-card-top">
        <span className={`priority-dot priority-${task.priority}`} />
        <span className={`priority-label priority-text-${task.priority}`}>{titleCase(task.priority)} priority</span>
        <span className="task-spacer" />
        <GripVertical size={16} className="muted-icon" />
      </div>
      <h4>{task.title}</h4>
      {task.description && <p className="task-description">{task.description}</p>}
      {task.status === 'blocked' && task.blockedReason && <div className="blocked-note"><CircleAlert size={14} />{task.blockedReason}</div>}
      <div className="task-card-footer">
        <span className={`task-due ${overdue ? 'overdue' : ''}`}><CalendarDays size={13} />{formatDate(task.dueDate)}{overdue ? ' · overdue' : ''}</span>
        <div className="task-actions">
          <select aria-label={`Change status for ${task.title}`} value={task.status} onChange={(event) => onStatusChange(task._id, event.target.value)}>
            <option value="todo">To do</option><option value="in_progress">In progress</option><option value="review">Review</option><option value="done">Done</option><option value="blocked">Blocked</option>
          </select>
          {onDelete && <button className="text-button danger-text" onClick={() => onDelete(task._id)}>Delete</button>}
        </div>
      </div>
    </article>
  );
}
