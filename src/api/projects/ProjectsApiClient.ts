import { ApiClient } from '@/api/ApiClient'
import type {
  AddProjectCommentInput,
  AssignProjectTaskInput,
  GetProjectTasksQuery,
  ProjectTaskInput,
  ProjectTaskPatchInput,
} from '@/types/projects/types/projects.request.types'
import type {
  CreateProjectTaskResult,
  ProjectActionResult,
  ProjectComment,
  ProjectStatus,
  ProjectTask,
  ProjectUnreadCounts,
  ProjectUser,
} from '@/types/projects/types/projects.response.types'

export class ProjectsApiClient extends ApiClient {
  getUsers(): Promise<ProjectUser[]> {
    return this.get<ProjectUser[]>('/projects/users')
  }

  getStatuses(): Promise<ProjectStatus[]> {
    return this.get<ProjectStatus[]>('/projects/task-statuses')
  }

  getTasks(query: GetProjectTasksQuery = {}): Promise<ProjectTask[]> {
    return this.get<ProjectTask[]>('/projects/tasks', { params: query })
  }

  getUnreadCounts(): Promise<ProjectUnreadCounts> {
    return this.get<ProjectUnreadCounts>('/projects/tasks/unread-counts')
  }

  getTask(id: string): Promise<ProjectTask> {
    return this.get<ProjectTask>(`/projects/tasks/${id}`)
  }

  createTask(input: ProjectTaskInput): Promise<CreateProjectTaskResult> {
    return this.post<CreateProjectTaskResult, ProjectTaskInput>('/projects/tasks', input)
  }

  patchTask(id: string, input: ProjectTaskPatchInput): Promise<ProjectTask> {
    return this.patch<ProjectTask, ProjectTaskPatchInput>(`/projects/tasks/${id}`, input)
  }

  deleteTask(id: string): Promise<ProjectActionResult> {
    return this.delete<ProjectActionResult>(`/projects/tasks/${id}`)
  }

  assignUser(id: string, input: AssignProjectTaskInput): Promise<ProjectActionResult> {
    return this.post<ProjectActionResult, AssignProjectTaskInput>(
      `/projects/tasks/${id}/assign`,
      input,
    )
  }

  unassignUser(id: string, userId: number): Promise<ProjectActionResult> {
    return this.delete<ProjectActionResult>(`/projects/tasks/${id}/assign/${userId}`)
  }

  markTaskAsRead(id: string): Promise<ProjectActionResult> {
    return this.post<ProjectActionResult>(`/projects/tasks/${id}/read`)
  }

  getComments(id: string): Promise<ProjectComment[]> {
    return this.get<ProjectComment[]>(`/projects/tasks/${id}/comments`)
  }

  addComment(
    id: string,
    input: AddProjectCommentInput,
    image?: File | null,
  ): Promise<ProjectComment> {
    if (!image) {
      return this.post<ProjectComment, AddProjectCommentInput>(
        `/projects/tasks/${id}/comments`,
        input,
      )
    }

    const formData = new FormData()
    formData.append('comment', input.comment)
    formData.append('image', image)

    return this.post<ProjectComment, FormData>(`/projects/tasks/${id}/comments`, formData)
  }

  deleteComment(id: string, commentId: number): Promise<ProjectActionResult> {
    return this.delete<ProjectActionResult>(`/projects/tasks/${id}/comments/${commentId}`)
  }
}

export const projectsApiClient = new ProjectsApiClient()
