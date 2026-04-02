import { GraphQLError } from "graphql";
import { streamAgentSearch } from "./services/agent";
import {
  listCompanies,
  listPlaysForUser,
  listUsersByCompany,
} from "./services/catalog";
import { resolvePermissions } from "./services/identity";

export const resolvers = {
  Query: {
    health: () => "BigSpring Gateway OK",
    companies: async () => {
      try {
        return await listCompanies();
      } catch (err) {
        console.error("companies query:", err);
        throw new GraphQLError(
          "Could not read companies from the database. Check Postgres is up, gateway POSTGRES_* in backend/.env, and seed data is loaded."
        );
      }
    },
    users: async (_: unknown, args: { company_id: string }) =>
      listUsersByCompany(args.company_id),
    plays: async (_: unknown, args: { user_id: string }) =>
      listPlaysForUser(args.user_id),
  },
  Subscription: {
    search: {
      subscribe: async function* (
        _: unknown,
        args: {
          input: {
            query: string;
            user_id: string;
            company_id: string;
            history: { role: string; content: string }[];
            selected_play_id?: string | null;
          };
        }
      ) {
        const { input } = args;
        let permissionContext: {
          allowed_play_ids: string[];
          company_id: string;
        };
        try {
          permissionContext = await resolvePermissions(input.user_id);
        } catch {
          throw new GraphQLError("Could not resolve user permissions");
        }

        if (
          permissionContext.company_id &&
          permissionContext.company_id !== input.company_id
        ) {
          throw new GraphQLError("company_id does not match user record");
        }

        let selectedPlayId = input.selected_play_id ?? null;
        if (
          selectedPlayId &&
          !permissionContext.allowed_play_ids.includes(selectedPlayId)
        ) {
          selectedPlayId = null;
        }

        for await (const chunk of streamAgentSearch({
          query: input.query,
          user_id: input.user_id,
          history: input.history ?? [],
          permission_context: permissionContext,
          selected_play_id: selectedPlayId,
        })) {
          yield { search: chunk };
        }
      },
    },
  },
};
