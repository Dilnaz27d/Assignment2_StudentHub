import { memo } from 'react';
import { Card } from '../../../shared/ui/Card';

// ПРЕЗЕНТЕР: карточка выбранного студента с оценками.
function StudentDetailsComponent({ student }) {
  if (!student) {
    return (
      <Card title="Student details" className="details">
        <p className="muted">Click a row to see the student's grades.</p>
      </Card>
    );
  }

  return (
    <Card title="Student details" className="details">
      <p className="details__name">{student.name}</p>
      <p className="muted">{student.email}</p>
      <dl className="details__facts">
        <dt>Faculty</dt>
        <dd>{student.faculty}</dd>
        <dt>Year</dt>
        <dd>{student.year}</dd>
        <dt>City</dt>
        <dd>{student.city}</dd>
        <dt>Status</dt>
        <dd>{student.status}</dd>
        <dt>GPA</dt>
        <dd>
          {student.gpa.toFixed(2)} (rank #{student.rank})
        </dd>
      </dl>
      <table className="grades">
        <thead>
          <tr>
            <th>Course</th>
            <th>Credits</th>
            <th>Score</th>
          </tr>
        </thead>
        <tbody>
          {student.grades.map((g) => (
            <tr key={g.course}>
              <td>{g.course}</td>
              <td>{g.credits}</td>
              <td>{g.score}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}

// ✅ React.memo: карточка меняется только при выборе другого студента.
export const StudentDetails = memo(StudentDetailsComponent);
