export interface AddB3HolidayCommand {
  /** `AAAA-MM-DD`. */
  readonly date: string;
  readonly description: string;
}
