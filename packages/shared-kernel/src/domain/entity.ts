/** ddd.md: entidade tem identidade; duas instâncias com o mesmo id são a mesma entidade. */
export abstract class Entity<Id> {
  readonly id: Id;

  protected constructor(id: Id) {
    this.id = id;
  }

  equals(other: Entity<Id>): boolean {
    return this.id === other.id;
  }
}
