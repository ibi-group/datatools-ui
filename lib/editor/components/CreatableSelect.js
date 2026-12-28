// @flow

import React from 'react'
import {Creatable} from 'react-select'

import type {ReactSelectOption} from '../../types'

type Props = {
  disabled?: boolean,
  onChange: (val: ?string) => void,
  onDraftChange?: (hasDraft: boolean) => void,
  options: Array<ReactSelectOption>,
  placeholder: string,
  value: ?string
}

/**
 * Select box that allows creation of new elements
 */
const CreatableSelect = ({
  disabled,
  onChange,
  onDraftChange,
  options,
  placeholder,
  value
}: Props) => {
  // React Select v1 mutates the options array when creating an option.
  const availableOptions = [...options]

  // Include newly created values that have not yet been saved.
  if (value && !availableOptions.some(option => option.value === value)) {
    availableOptions.push({label: value, value})
  }

  return (
    <Creatable
      disabled={disabled}
      onBlur={onDraftChange && (event => {
        // Commit a pending ID before Save runs and react-select clears the search text.
        const input = event.target.value
        if (input && input !== value) onChange(input)
      })}
      onChange={onChange}
      onInputChange={onDraftChange && (input => {
        onDraftChange(!!input && input !== value)
        return input
      })}
      options={availableOptions}
      placeholder={placeholder}
      simpleValue
      value={value || null}
    />
  )
}

export default CreatableSelect
