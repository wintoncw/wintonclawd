'use client';

import { useState, useCallback, useMemo } from 'react';
import { DndContext, DragEndEvent, DragOverEvent, DragStartEvent, DragOverlay, PointerSensor, TouchSensor, useSensor, useSensors, closestCorners } from '@dnd-kit/core';
import { COLUMNS, Task, TaskStatus } from '@/lib/types';
import { useTaskStore } from '@/stores/taskStore';
import Column from './Column';
import TaskModal from '../task/TaskModal';
import { MobileBoardTabs } from './MobileBoardTabs';

export default function Board() {
  const tasks = useTaskStore((s) => s.tasks);
  const reorderTasks = useTaskStore((s) => s.reorderTasks);
  const moveTask = useTaskStore((s) => s.moveTask);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [defaultStatus, setDefaultStatus] = useState<TaskStatus>('todo');
  const [mobileActiveColumn, setMobileActiveColumn] = useState<TaskStatus>('todo');
  const [activeDragId, setActiveDragId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 5 } })
  );

  const getColumnTasks = useCallback(
    (status: TaskStatus) =>
      tasks.filter((t) => t.status === status).sort((a, b) => a.order - b.order),
    [tasks]
  );

  const taskCounts = useMemo(() => ({
    todo: tasks.filter((t) => t.status === 'todo').length,
    'in-progress': tasks.filter((t) => t.status === 'in-progress').length,
    done: tasks.filter((t) => t.status === 'done').length,
  }), [tasks]);

  const handleDragStart = (event: DragStartEvent) => {
    setActiveDragId(event.active.id as string);
  };

  const handleDragCancel = () => {
    setActiveDragId(null);
  };

  const handleDragOver = (event: DragOverEvent) => {
    const { active, over } = event;
    if (!over) return;

    const activeId = active.id as string;
    const overId = over.id as string;

    const activeTask = tasks.find((t) => t.id === activeId);
    if (!activeTask) return;

    const isOverColumn = COLUMNS.some((c) => c.id === overId);
    if (isOverColumn) {
      const overStatus = overId as TaskStatus;
      if (activeTask.status !== overStatus) {
        moveTask(activeId, overStatus);
      }
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over) return;

    const activeId = active.id as string;
    const overId = over.id as string;

    if (activeId === overId) return;

    const overTask = tasks.find((t) => t.id === overId);
    const isOverColumn = COLUMNS.some((c) => c.id === overId);

    if (overTask) {
      reorderTasks(activeId, overId, overTask.status);
    } else if (isOverColumn) {
      moveTask(activeId, overId as TaskStatus);
    }

    setActiveDragId(null);
  };

  const activeDragTask = activeDragId ? tasks.find((t) => t.id === activeDragId) : null;

  const openAdd = (status: TaskStatus) => {
    setEditingTask(null);
    setDefaultStatus(status);
    setModalOpen(true);
  };

  const openEdit = (task: Task) => {
    setEditingTask(task);
    setModalOpen(true);
  };

  const activeColumnData = COLUMNS.find((col) => col.id === mobileActiveColumn)!;

  return (
    <>
      <DndContext sensors={sensors} collisionDetection={closestCorners} onDragStart={handleDragStart} onDragOver={handleDragOver} onDragEnd={handleDragEnd} onDragCancel={handleDragCancel}>
        {/* Mobile view: tabs + single column */}
        <div className="block sm:hidden h-full flex flex-col">
          <MobileBoardTabs
            activeColumn={mobileActiveColumn}
            onColumnChange={setMobileActiveColumn}
            taskCounts={taskCounts}
          />
          <div className="flex-1 p-4 overflow-auto">
            <Column
              id={activeColumnData.id}
              title={activeColumnData.title}
              tasks={getColumnTasks(activeColumnData.id)}
              onAddTask={() => openAdd(activeColumnData.id)}
              onEditTask={openEdit}
            />
          </div>
        </div>

        {/* Desktop view: 3-column grid */}
        <div className="hidden sm:grid h-full grid-cols-3 gap-4 p-4">
          {COLUMNS.map((col) => (
            <Column
              key={col.id}
              id={col.id}
              title={col.title}
              tasks={getColumnTasks(col.id)}
              onAddTask={() => openAdd(col.id)}
              onEditTask={openEdit}
            />
          ))}
        </div>
        <DragOverlay dropAnimation={null}>
          {activeDragTask ? (
            <div className="cursor-grabbing rounded-lg border border-blue-300 bg-white p-3 shadow-xl dark:border-blue-600 dark:bg-gray-900 opacity-90 rotate-[2deg] max-w-xs">
              <div className="flex items-start gap-2">
                <div className="flex-1 min-w-0">
                  <span className="font-medium text-sm truncate block">{activeDragTask.title}</span>
                  {activeDragTask.description && (
                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400 line-clamp-2">{activeDragTask.description}</p>
                  )}
                </div>
              </div>
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>
      <TaskModal
        open={modalOpen}
        task={editingTask}
        defaultStatus={defaultStatus}
        onClose={() => setModalOpen(false)}
      />
    </>
  );
}
