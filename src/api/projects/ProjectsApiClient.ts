import { ApiClient } from '@/api/ApiClient'
import type {
  AddProjectCommentInput,
  AssignProjectInput,
  GetProjectsQuery,
  ProjectInput,
  ProjectPatchInput,
} from '@/types/projects/requests/projects.request.types'
import type {
  CreateProjectResult,
  ProjectActionResult,
  ProjectComment,
  ProjectStatus,
  Project,
  ProjectUnreadCounts,
  ProjectUser,
} from '@/types/projects/responses/projects.response.types'

export class ProjectsApiClient extends ApiClient {
  getUsers(): Promise<ProjectUser[]> {
    return this.get<ProjectUser[]>('/projects/users')
  }

  getStatuses(): Promise<ProjectStatus[]> {
    return this.get<ProjectStatus[]>('/projects/statuses')
  }

  getProjects(query: GetProjectsQuery = {}): Promise<Project[]> {
    return this.get<Project[]>('/projects', { params: query })
  }

  getUnreadCounts(): Promise<ProjectUnreadCounts> {
    return this.get<ProjectUnreadCounts>('/projects/unread-counts')
  }

  getProject(id: string): Promise<Project> {
    return this.get<Project>(`/projects/${id}`)
  }

  createProject(input: ProjectInput): Promise<CreateProjectResult> {
    return this.post<CreateProjectResult, ProjectInput>('/projects', input)
  }

  patchProject(id: string, input: ProjectPatchInput): Promise<Project> {
    return this.patch<Project, ProjectPatchInput>(`/projects/${id}`, input)
  }

  deleteProject(id: string): Promise<ProjectActionResult> {
    return this.delete<ProjectActionResult>(`/projects/${id}`)
  }

  assignUser(id: string, input: AssignProjectInput): Promise<ProjectActionResult> {
    return this.post<ProjectActionResult, AssignProjectInput>(
      `/projects/${id}/assign`,
      input,
    )
  }

  unassignUser(id: string, userId: number): Promise<ProjectActionResult> {
    return this.delete<ProjectActionResult>(`/projects/${id}/assign/${userId}`)
  }

  markProjectAsRead(id: string): Promise<ProjectActionResult> {
    return this.post<ProjectActionResult>(`/projects/${id}/read`)
  }

  getComments(id: string): Promise<ProjectComment[]> {
    return this.get<ProjectComment[]>(`/projects/${id}/comments`)
  }

  addComment(
    id: string,
    input: AddProjectCommentInput,
    image?: File | null,
  ): Promise<ProjectComment> {
    if (!image) {
      return this.post<ProjectComment, AddProjectCommentInput>(
        `/projects/${id}/comments`,
        input,
      )
    }

    const formData = new FormData()
    formData.append('comment', input.comment)
    formData.append('image', image)

    return this.post<ProjectComment, FormData>(`/projects/${id}/comments`, formData)
  }

  deleteComment(id: string, commentId: number): Promise<ProjectActionResult> {
    return this.delete<ProjectActionResult>(`/projects/${id}/comments/${commentId}`)
  }
}

export const projectsApiClient = new ProjectsApiClient()
