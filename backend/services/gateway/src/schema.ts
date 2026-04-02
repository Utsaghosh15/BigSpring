export const typeDefs = `#graphql
  type Company {
    id: String!
    name: String!
    description: String
  }

  type User {
    id: String!
    username: String!
    display_name: String
    role: String
    company_id: String!
  }

  type Play {
    id: String!
    title: String!
  }

  type Query {
    health: String
    companies: [Company!]!
    users(company_id: String!): [User!]!
    plays(user_id: String!): [Play!]!
  }

  type Subscription {
    search(input: SearchInput!): SearchChunk!
  }

  input SearchInput {
    query: String!
    user_id: String!
    company_id: String!
    history: [MessageInput!]!
    selected_play_id: String
  }

  input MessageInput {
    role: String!
    content: String!
  }

  type SearchChunk {
    type: String!
    data: String!
  }
`;
