export type SocketActor = {
  id: number
  username: string
}

export type SocketChangeEvent = {
  actor: SocketActor | null
}
