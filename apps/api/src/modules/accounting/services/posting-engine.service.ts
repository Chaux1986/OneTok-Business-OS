import type {
  JournalService,
} from "./journal.service.js";

import type {
  CreateJournalEntryDtoType,
} from "../dto/journal.dto.js";

import type {
  JournalEntryRepository,
} from "../repositories/journal-entry.repository.js";


type Tx =
  Parameters<
    Parameters<
      JournalEntryRepository["withTransaction"]
    >[0]
  >[0];


export class PostingEngineService {

  constructor(
    private readonly journal: JournalService,
  ) {}


  async post(
    id: string,
    companyId: string,
  ) {

    return this.journal.post(id, companyId);

  }


  async batchPost(
    ids: string[],
    companyId: string,
  ) {

    const results:
      { id: string; success: boolean; error?: string }[] =
      [];

    for (const id of ids) {

      try {

        await this.journal.post(id, companyId);

        results.push({
          id,
          success: true,
        });

      } catch (error) {

        results.push({
          id,
          success: false,
          error: (error as Error).message,
        });

      }

    }

    return results;

  }


  async createAndPost(
    data: {
      companyId: string;
      userId: string;
      date: string;
      type: string;
      description?: string;
      reference?: string;
      lines: {
        accountId: string;
        debit: string;
        credit: string;
        description?: string;
      }[];
    },
    tx?: Tx,
  ) {

    const created =
      await this.journal.create({
        companyId: data.companyId,
        userId: data.userId,
        date: data.date,
        type: data.type as CreateJournalEntryDtoType["type"],
        description: data.description,
        reference: data.reference,
        lines: data.lines,
      }, tx);

    await this.journal.post(
      created.id,
      data.companyId,
      tx,
    );

    return this.journal.getById(
      created.id,
      data.companyId,
      tx,
    );

  }

}
