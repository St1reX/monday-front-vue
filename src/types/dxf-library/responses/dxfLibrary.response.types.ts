export type DxfLibraryFile = { type: 'file'; name: string; path: string }

export type DxfLibraryFolder = {
  type: 'folder'
  name: string
  path: string
  children: DxfLibraryEntry[]
}

export type DxfLibraryEntry = DxfLibraryFolder | DxfLibraryFile
