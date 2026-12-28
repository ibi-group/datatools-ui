// @flow

import moment from 'moment'
import * as React from 'react'
import {Checkbox, FormControl, FormGroup, ControlLabel, Tooltip, OverlayTrigger} from 'react-bootstrap'
import DateTimeField from 'react-bootstrap-datetimepicker'
import Dropzone from 'react-dropzone'
import Select from 'react-select'

import * as activeActions from '../actions/active'
import * as editorActions from '../actions/editor'
import {getEntityName, getTableById} from '../util/gtfs'
import {FIELD_PROPS} from '../util/types'
import {doesNotExist} from '../util/validation/validation'
import GtfsServiceSelect from '../../common/components/GtfsServiceSelect'
import TimezoneSelect from '../../common/components/TimezoneSelect'
import LanguageSelect from '../../common/components/LanguageSelect'
import {getComponentMessages} from '../../common/util/config'
import toSentenceCase from '../../common/util/text'
import type {Entity, Feed, GtfsAgency, GtfsLocation, GtfsRoute, GtfsSpecField, GtfsStop} from '../../types'
import type {EditorTables} from '../../types/reducers'

import ColorField from './ColorField'
import CreatableSelect from './CreatableSelect'
import HourMinuteInput from './HourMinuteInput'
import LocationGroupsEditor from './LocationGroupsEditor'
import GenericEntitySelector from './EntitiySelector'
import RouteTypeSelect from './RouteTypeSelect'
import VirtualizedEntitySelect from './VirtualizedEntitySelect'

type Props = {
  // locationGroupOptions: Array<LocationGroupOption>,
  activeComponent: string,
  activeEntity?: Entity,
  approveGtfsDisabled: boolean,
  currentValue: any,
  feedSource?: Feed, // Optional, but needed for uploadBrandingAsset.
  field: GtfsSpecField,
  isNotValid: boolean,
  onChange?: any => void,
  onNetworkDraftChange?: (hasDraft: boolean) => void,
  serviceIds?: ?Array<string>,
  tableData?: EditorTables,
  updateActiveGtfsEntity?: typeof activeActions.updateActiveGtfsEntity,
  uploadBrandingAsset?: typeof editorActions.uploadBrandingAsset,
  zoneOptions?: Array<any>
}

const agencyToOption = (agency: GtfsAgency) => ({
  value: agency.agency_id,
  label: agency.agency_name,
  agency
})

const entityToOption = (entity: ?Entity, key: string) => {
  return entity
    ? {
      value: entity[key],
      label: getEntityName(entity),
      entity
    }
    : null
}

export default class EditorInput extends React.Component<Props> {
  messages = getComponentMessages('EditorInput')
  /**
   * Helper method for processing field value changes.
   */
  _processFieldChange = (val: any) => {
    const {
      activeEntity,
      field,
      onChange,
      updateActiveGtfsEntity
    } = this.props
    onChange && onChange(val)
    const activeComponent = field.activeComponentOverride || this.props.activeComponent

    updateActiveGtfsEntity && activeEntity && updateActiveGtfsEntity({
      component: activeComponent,
      entity: activeEntity,
      props: {[field.name]: val}
    })
  }

  _onColorChange = (color: any) => {
    this._processFieldChange(color.hex.split('#')[1])
  }

  _onDateChange = (millis: number) => {
    this._processFieldChange(moment(+millis).format('YYYYMMDD'))
  }

  _onDowChange = (evt: SyntheticInputEvent<HTMLInputElement>) => {
    this._processFieldChange(evt.target.checked ? 1 : 0)
  }

  _onInputChange = (evt: SyntheticInputEvent<HTMLInputElement>) => {
    this._processFieldChange(evt.target.value)
  }

  _onHourMinuteInputChange = (seconds: number) => {
    this._processFieldChange(seconds / 60) // Maintain the state in minutes, since that is what the field type is.
  }

  _onRouteTypeChange = (currentNode: any) => {
    this._processFieldChange(currentNode.value)
  }

  _onSelectChange = (option: any) => {
    this._processFieldChange(option ? option.value : null)
  }

  _uploadBranding = (files: Array<File>) => {
    const {uploadBrandingAsset, feedSource, activeEntity, activeComponent} = this.props
    if (feedSource && uploadBrandingAsset && activeEntity && activeEntity.id !== null) {
      uploadBrandingAsset(feedSource.id, activeEntity.id, activeComponent, files[0])
    } else {
      throw new Error('EditorInput needs feedSource and uploadBrandingAsset props (and valid entity id) defined in order to use this._uploadBranding private method.')
    }
  }

  // eslint-disable-next-line complexity
  render () {
    const {
      activeEntity,
      activeComponent,
      approveGtfsDisabled,
      currentValue,
      field,
      isNotValid,
      tableData,
      zoneOptions
    } = this.props
    const editorField = field.displayName || field.name
    const formProps = {}
    formProps.controlId = `${editorField}`
    formProps.className = `col-xs-${field.columnWidth}`
    if (isNotValid) {
      formProps.validationState = 'error'
    } else if (field.required) {
      formProps.validationState = 'success'
    }
    const fieldType = FIELD_PROPS.find(f => f.inputType === field.inputType) || {}
    const value = !doesNotExist(currentValue)
      ? currentValue
      : undefined
    const fieldProps = {
      value,
      placeholder: field.placeholder || '',
      onChange: this._onInputChange,
      ...fieldType.props
    }
    const basicLabel = field.helpContent
      ? <OverlayTrigger
        placement='right'
        overlay={<Tooltip id='tooltip'>{field.helpContent}</Tooltip>}>
        <ControlLabel>
          <small>{editorField}{field.required ? ' *' : ''}</small>
        </ControlLabel>
      </OverlayTrigger>
      : <ControlLabel>
        <small>{editorField}{field.required ? ' *' : ''}</small>
      </ControlLabel>
    switch (field.inputType) {
      case 'GTFS_ID':
      case 'TEXT':
      case 'TIME':
      case 'GTFS_TRIP':
      case 'EMAIL':
      case 'GTFS_SHAPE':
      case 'LATITUDE':
      case 'LONGITUDE':
      case 'NUMBER':
      case 'POSITIVE_INT':
      case 'POSITIVE_NUM':
      case 'GTFS_BLOCK':
      case 'GTFS_FARE':
      case 'GTFS_SERVICE': {
        // Ensure that an empty string is passed to value prop, so that on 'undo'
        // the input value will revert back to a blank field.
        const stringValue = typeof fieldProps.value === 'undefined'
          ? ''
          : fieldProps.value
        return (
          <FormGroup {...formProps}>
            {basicLabel}
            <FormControl {...fieldProps} value={stringValue} />
          </FormGroup>
        )
      }
      case 'GTFS_SERVICE_DROPDOWN': {
        const { serviceIds } = this.props
        if (!serviceIds) return null
        return (
          <FormGroup {...formProps}>
            {basicLabel}
            <GtfsServiceSelect
              clearable={!field.required}
              onChange={this._onSelectChange}
              serviceIds={serviceIds}
              value={currentValue}
            />
          </FormGroup>
        )
      }
      case 'URL': {
        // Ensure that an empty string is passed to value prop, so that on 'undo'
        // the input value will revert back to a blank field.
        const stringValue = typeof fieldProps.value === 'undefined'
          ? ''
          : fieldProps.value
        const elements = [
          <FormGroup {...formProps} key={`${editorField}-input`}>
            {basicLabel}
            <FormControl {...fieldProps} value={stringValue} />
          </FormGroup>
        ]
        if (field.name.indexOf('_branding_url') > -1) {
          const url: ?string = activeEntity && activeEntity[field.name]
          elements.push(
            <FormGroup
              className='col-xs-12'
              key={`${editorField}-upload`}>
              <ControlLabel>{this.messages('uploadAsset').replace('%activeComponent%', activeComponent)}</ControlLabel>
              <Dropzone
                accept='image/*'
                multiple={false}
                onDrop={this._uploadBranding}>
                <div style={{marginBottom: '10px'}}>{this.messages('dropImage').replace('%activeComponent%', activeComponent)}</div>
                {url
                  ? <img
                    alt={field.name}
                    className='img-responsive'
                    src={url} />
                  : null
                }
              </Dropzone>
            </FormGroup>
          )
          return <span>{elements}</span>
        }
        return elements
      }
      case 'GTFS_ZONE':
        if (!zoneOptions) return null // Explicit check for zone options to make flow happy
        return (
          <FormGroup {...formProps}>
            {basicLabel}
            <CreatableSelect
              onChange={this._processFieldChange}
              options={zoneOptions}
              placeholder={this.messages('creatableSelectPlaceholder').replace('%name%', field.name)}
              value={currentValue}
            />
          </FormGroup>
        )
      case 'GTFSFLEX_LOCATION_GROUP':
        return (
          <FormGroup {...formProps}>
            {basicLabel}
            {/* <LocationGroupSelect
              addCreateOption
              onChange={this._onSelectChange}
              value={currentValue}
              // options={locationGroupOptions}
            /> */}
          </FormGroup>
        )
      case 'TIMEZONE':
        return (
          <FormGroup {...formProps}>
            {basicLabel}
            <TimezoneSelect
              clearable={!field.required}
              onChange={this._onSelectChange}
              value={currentValue}
            />
          </FormGroup>
        )
      case 'HOUR_MINUTE_INPUT' :
        return (
          <FormGroup {...formProps}>
            {basicLabel}
            <HourMinuteInput
              onChange={this._onHourMinuteInputChange}
              seconds={value && value * 60}
              standaloneInput
              showSeconds={false}
            />
          </FormGroup>
        )
      case 'LANGUAGE':
        return (
          <FormGroup {...formProps}>
            {basicLabel}
            <LanguageSelect
              clearable={false}
              onChange={this._onSelectChange}
              value={currentValue}
            />
          </FormGroup>
        )
      case 'DATE':
        const defaultValue = /end/.test(editorField)
          ? +moment().startOf('day').add(3, 'months')
          : +moment().startOf('day')
        const dateTimeProps = {}
        dateTimeProps.mode = 'date'
        dateTimeProps.dateTime = currentValue ? +moment(currentValue) : defaultValue
        dateTimeProps.onChange = this._onDateChange
        if (!currentValue) {
          dateTimeProps.defaultText = this.messages('selectDate')
        }
        return (
          <FormGroup {...formProps}>
            {basicLabel}
            <DateTimeField {...dateTimeProps} />
          </FormGroup>
        )
      case 'COLOR':
        return (
          <ColorField
            field={field}
            formProps={formProps}
            label={basicLabel}
            onChange={this._onColorChange}
            value={value} />
        )
      case 'DAY_OF_WEEK_BOOLEAN':
        return (
          <span>
            <span>
              {editorField === 'monday' // insert label for entire category on first checkbox
                ? <div className='col-xs-12'><ControlLabel>{this.messages('daysOfService')}</ControlLabel></div>
                : null
              }
            </span>
            <span className='col-xs-3'>
              <Checkbox
                inline
                checked={currentValue === 1}
                onChange={this._onDowChange}>
                <small>{toSentenceCase(editorField.substr(0, 3))}</small>
              </Checkbox>
            </span>
          </span>
        )
      case 'DROPDOWN':
        const options = field.options || []
        return (
          <FormGroup
            {...formProps}
            className={field.columnWidth ? `col-xs-${field.columnWidth}` : 'col-xs-12'}>
            {basicLabel}
            <FormControl
              {...fieldProps}
              disabled={approveGtfsDisabled && field.adminOnly}
              // set value to '' to allow for selection of disabled option
              value={!doesNotExist(value) ? value : ''}
            >
              {/* Add field for empty string value if that is not an allowable option so that user selection triggers onChange */}
              {options.findIndex(option => option.value === '') === -1 && (
                <option disabled value=''>
                  {field.required ? this.messages('selectOption') : this.messages('optional') }
                </option>
              )}
              {field.options && field.options.map(o => (
                <option value={o.value} key={o.value}>{o.text || o.value}</option>
              ))}
            </FormControl>
          </FormGroup>
        )
      case 'GTFS_ROUTE': {
        const routes = getTableById(tableData, 'route')
        const key = 'route_id'
        const route = routes.find(s => s[key] === currentValue)
        return (
          <VirtualizedEntitySelect
            value={entityToOption(route, key)}
            component={'route'}
            entityKey={key}
            entities={routes}
            onChange={this._onSelectChange} />
        )
      }
      case 'GTFS_ROUTE_TYPE': {
        return (
          <FormGroup {...formProps}>
            {basicLabel}
            <RouteTypeSelect
              field={field}
              onRouteTypeChange={this._onRouteTypeChange}
              routeType={parseInt(currentValue, 10)}
            />
          </FormGroup>
        )
      }
      case 'GTFS_AGENCY':
        const agencies = getTableById(tableData, 'agency')
        const agency = agencies.find(a => a.agency_id === currentValue)
        return (
          <FormGroup {...formProps}>
            {basicLabel}
            <Select
              placeholder={this.messages('selectAgency')}
              clearable
              value={agency
                ? agencyToOption(agency)
                : currentValue !== null
                  // Still display agency_id value for route if not null
                  ? {value: currentValue}
                  : null
              }
              onChange={this._onSelectChange}
              options={agencies.map(agencyToOption)} />
          </FormGroup>
        )
      case 'GTFS_STOP': {
        // Create copy of stops table (because of destructive splice operation
        // below).
        const stops: Array<GtfsStop> = [...getTableById(tableData, 'stop')]
        const key = 'stop_id'
        // Remove current entity from list of stops because this is only used
        // for parent_station selection and we can't make the self the parent).
        if (activeEntity) {
          const castedEntity = ((activeEntity: any): GtfsStop)
          const activeStopIndex = stops.findIndex(s => s[key] === castedEntity[key])
          if (activeStopIndex !== -1) {
            stops.splice(activeStopIndex, 1)
          }
        }
        return (
          <FormGroup {...formProps}>
            {basicLabel}
            <VirtualizedEntitySelect
              value={entityToOption(stops.find(s => s[key] === currentValue), key)}
              component={'stop'}
              entityKey={key}
              entities={stops}
              onChange={this._onSelectChange} />
          </FormGroup>
        )
      }
      case 'GTFS_STOP_OR_LOCATION_LIST': {
        const stops: Array<GtfsStop> = getTableById(tableData, 'stop')
        const locations: Array<GtfsLocation> = getTableById(tableData, 'location')

        return (
          <FormGroup {...formProps}>
            <ControlLabel><small>Locations</small></ControlLabel>
            <LocationGroupsEditor
              currentValue={currentValue}
              locations={locations}
              processFieldChange={this._processFieldChange}
              stops={stops}
            />
          </FormGroup>
        )
      }
      // TODO: fare_product and fare_media could likely be refactored to use the GenericEntitySelector component.
      case 'GTFS_FARE_PRODUCT':
        const fareProducts = getTableById(tableData, 'fareproduct').map(fareProduct => ({
          label: `${fareProduct.fare_product_id} (${fareProduct.fare_media_id})`,
          value: fareProduct.fare_product_id
        }))
        return (
          <FormGroup {...formProps}>
            {basicLabel}
            <Select
              clearable
              onChange={this._onSelectChange}
              options={fareProducts}
              value={currentValue}
            />
          </FormGroup>
        )
      case 'GTFS_FARE_MEDIA':
        const fareMedia = getTableById(tableData, 'faremedia').map(fareMedia => ({
          label: `${fareMedia.fare_media_name} (${fareMedia.fare_media_id})`,
          value: fareMedia.fare_media_id
        }))
        return (
          <FormGroup {...formProps}>
            {basicLabel}
            <Select
              clearable
              onChange={this._onSelectChange}
              options={fareMedia}
              value={currentValue}
            />
          </FormGroup>
        )
      case 'GTFS_STOP_AREA':
        // FARE-TODO: add area selector for fare_leg_rule editing
        const areas = getTableById(tableData, 'area')
        let stopAreaIds: Array<string> = []
        if (activeComponent === 'stop') {
          const stop = ((activeEntity: any): GtfsStop)
          stopAreaIds = stop.stop_area_ids ? stop.stop_area_ids.split('§').filter(Boolean) : []
        }
        return (
          <FormGroup {...formProps}>
            {basicLabel}
            <GenericEntitySelector
              currentValue={stopAreaIds}
              entities={areas}
              genericEntityName='area'
              processFieldChange={this._processFieldChange}
            />
          </FormGroup>
        )
      case 'GTFS_ROUTE_NETWORK':
        // FARE-TODO: Show onhover if disabled explaining why.
        const networks = getTableById(tableData, 'network')
        let routeNetworkIds: Array<string> = []
        let routeNetworkDisabled = false
        if (activeComponent === 'route') {
          const route = ((activeEntity: any): GtfsRoute)
          if (route.network_id !== null) {
            routeNetworkDisabled = true
          }
          routeNetworkIds = route.route_network_ids ? route.route_network_ids.split('§').filter(Boolean) : []
        }
        return (
          <FormGroup {...formProps}>
            {basicLabel}
            <GenericEntitySelector
              currentValue={routeNetworkIds}
              disabled={routeNetworkDisabled}
              entities={networks}
              genericEntityName='route network'
              processFieldChange={this._processFieldChange}
            />
          </FormGroup>
        )
      case 'NETWORK_CREATOR':
        let networkDisabled = false
        if (activeComponent === 'route') {
          if (activeEntity && activeEntity.route_network_ids) {
            networkDisabled = true // FARE-TODO: Show onhover if disabled explaining why.
          }
          if (getTableById(tableData, 'network').length > 0) {
            networkDisabled = true // FARE-TODO: Show onhover if disabled explaining why.
          }
        }
        const networksInRoutes = [
          ...new Set(
            getTableById(tableData, 'route')
              .map(route => route.network_id)
              .filter(Boolean)
          )
        ].map(networkId => ({
          label: networkId,
          value: networkId
        }))
        return (
          <FormGroup {...formProps}>
            {basicLabel}
            <CreatableSelect
              disabled={networkDisabled}
              onChange={this._processFieldChange}
              onDraftChange={this.props.onNetworkDraftChange}
              options={networksInRoutes}
              placeholder={this.messages('creatableSelectPlaceholder').replace('%name%', field.name)}
              value={currentValue}
            />
          </FormGroup>
        )
      case 'GTFS_RIDER_CATEGORY':
        const riderCategories = getTableById(tableData, 'ridercategory').map(riderCategory => ({
          label: `${riderCategory.rider_category_id}`,
          value: riderCategory.rider_category_id
        }))
        return (
          <FormGroup {...formProps}>
            {basicLabel}
            <Select
              clearable
              onChange={this._onSelectChange}
              options={riderCategories}
              value={currentValue}
            />
          </FormGroup>
        )
      case 'NETWORK_SELECTOR':
        let availableNetworkIds = getTableById(tableData, 'network').map(network => network.network_id)
        if (availableNetworkIds.length === 0) {
          availableNetworkIds = [...new Set(getTableById(tableData, 'route').map(r => r.network_id).filter(Boolean))]
        }
        const availableNetworks = availableNetworkIds.map(networkId => ({
          label: networkId,
          value: networkId
        }))
        return (
          <FormGroup {...formProps}>
            {basicLabel}
            <Select
              clearable
              onChange={this._onSelectChange}
              options={availableNetworks}
              value={currentValue}
            />
          </FormGroup>
        )
      case 'GTFS_AREA':
        const gtfsAreas = getTableById(tableData, 'area').map(area => ({
          label: `${area.area_name} (${area.area_id})`,
          value: area.area_id
        }))
        return (
          <FormGroup {...formProps}>
            {basicLabel}
            <Select
              clearable
              onChange={this._onSelectChange}
              options={gtfsAreas}
              value={currentValue}
            />
          </FormGroup>
        )
      default:
        return null
    }
  }
}
