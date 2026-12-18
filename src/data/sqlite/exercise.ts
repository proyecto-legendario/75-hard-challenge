import type { SqlDatabase } from '@/data/database';
import { newId } from '@/data/ids';
import type { ExerciseRecord, ExerciseRepository } from '@/data/repositories';

export function exerciseRepo(db: SqlDatabase): ExerciseRepository {
  return {
    list() {
      return db.getAllAsync<ExerciseRecord>(
        `SELECT id, created_at AS createdAt, updated_at AS updatedAt, deleted_at AS deletedAt,
                day_key AS dayKey, activity, minutes, task_id AS taskId,
                health_id AS healthId, started_at AS startedAt
           FROM exercise_entries WHERE deleted_at IS NULL
           ORDER BY day_key DESC, COALESCE(started_at, created_at) DESC, id`,
      );
    },

    async save({ id, dayKey, activity, minutes, taskId }) {
      const now = Date.now();
      if (id) {
        const keepTask = taskId === undefined;
        const result = await db.runAsync(
          `UPDATE exercise_entries SET day_key = ?, activity = ?, minutes = ?, updated_at = ?,
                  task_id = CASE WHEN ? THEN task_id ELSE ? END
            WHERE id = ? AND health_id IS NULL AND deleted_at IS NULL`,
          dayKey,
          activity,
          minutes,
          now,
          keepTask ? 1 : 0,
          taskId ?? null,
          id,
        );
        if (!result.changes) throw new Error('Exercise entry is unavailable');
      } else {
        await db.runAsync(
          `INSERT INTO exercise_entries (id, created_at, updated_at, day_key, activity, minutes, task_id)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          newId(),
          now,
          now,
          dayKey,
          activity,
          minutes,
          taskId ?? null,
        );
      }
    },

    async importWorkouts(entries) {
      const now = Date.now();
      for (const { dayKey, activity, minutes, healthId, startedAt } of entries) {
        await db.runAsync(
          `INSERT INTO exercise_entries (id, created_at, updated_at, day_key, activity, minutes, health_id, started_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(health_id) DO UPDATE SET day_key = excluded.day_key,
             activity = excluded.activity, minutes = excluded.minutes, updated_at = excluded.updated_at,
             started_at = excluded.started_at WHERE exercise_entries.deleted_at IS NULL`,
          newId(),
          now,
          now,
          dayKey,
          activity,
          minutes,
          healthId,
          startedAt,
        );
      }
    },

    async linkHealthTasks(links) {
      const now = Date.now();
      for (const { healthId, taskId } of links) {
        await db.runAsync(
          `UPDATE exercise_entries SET task_id = ?, updated_at = ?
            WHERE health_id = ? AND task_id IS NOT ?`,
          taskId,
          now,
          healthId,
          taskId,
        );
      }
    },

    async remove(id) {
      const now = Date.now();
      await db.runAsync(
        'UPDATE exercise_entries SET deleted_at = ?, updated_at = ? WHERE id = ? AND deleted_at IS NULL',
        now,
        now,
        id,
      );
    },
  };
}
