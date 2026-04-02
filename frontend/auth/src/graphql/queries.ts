import { gql } from '@apollo/client'

export const GET_COMPANIES = gql`
  query GetCompanies {
    companies {
      id
      name
      description
    }
  }
`

export const GET_USERS = gql`
  query GetUsers($company_id: String!) {
    users(company_id: $company_id) {
      id
      username
      display_name
      role
      company_id
    }
  }
`

export const GET_PLAYS = gql`
  query GetPlays($user_id: String!) {
    plays(user_id: $user_id) {
      id
      title
    }
  }
`
