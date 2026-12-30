export interface Store {
  name: string
  supported: boolean
  get: (key: string) => any
  set: (key: string, value: any) => any
  delete: (key: string) => any
  /** @deprecated The SDK never calls it. Use `delete`. */
  remove?: (key: string) => void
}
