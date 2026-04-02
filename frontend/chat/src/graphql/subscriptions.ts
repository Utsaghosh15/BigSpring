import { gql } from '@apollo/client'

export const SEARCH_SUBSCRIPTION = gql`
  subscription Search($input: SearchInput!) {
    search(input: $input) {
      type
      data
    }
  }
`
