// @ts-nocheck

import Input from "@blaze-react/input";
import Modal from "@blaze-react/modal";
import PropTypes from "prop-types";
import React, { useEffect, useState } from "react";
import { DEFAULT_LINK_OPTIONS, getLinkOptions } from "./link-options";
import { getLinkEntityAtSelection, hasSelectedLink } from "./link-utils";

const LINK_OPTION_FIELDS = [
  { key: "newTab", label: "Open in a new tab" },
  { key: "nofollow", label: "nofollow" },
  { key: "sponsored", label: "Sponsored" },
];

// Mirrors Blaze's EditorView link modal; its editor-view-link-modal styles apply.
const EditorViewLinkModal = ({
  editorState,
  onClose,
  onSave,
  onRemove,
  linkContentState,
}) => {
  const linkEntityKey = getLinkEntityAtSelection(editorState);
  const [url, setUrl] = useState("");
  // A caret inside a link edits that link, as clicking it does.
  const [componentState] = useState(() => {
    if (linkContentState) {
      return linkContentState;
    }
    if (!linkEntityKey || !editorState.getSelection().isCollapsed()) {
      return null;
    }
    return {
      contentState: editorState.getCurrentContent(),
      entityKey: linkEntityKey,
    };
  });
  const [options, setOptions] = useState(DEFAULT_LINK_OPTIONS);

  const toggleOption = (key) => () =>
    setOptions((current) => ({ ...current, [key]: !current[key] }));

  const handleOnChange = ({ value }) => setUrl(value);
  const isExistingLink = !!componentState || !!linkEntityKey;
  const canRemoveLink = !!componentState || hasSelectedLink(editorState);

  useEffect(() => {
    const selection = editorState.getSelection();
    const anchorKey = selection.getAnchorKey();
    const currentContent = editorState.getCurrentContent();
    const currentContentBlock = currentContent.getBlockForKey(anchorKey);
    const start = selection.getStartOffset();
    const end = selection.getEndOffset();
    const selectedText = currentContentBlock.getText().slice(start, end);

    if (!selection.isCollapsed() && selectedText !== "") {
      if (start !== end) {
        const blockWithLinkAtBeginning = currentContent.getBlockForKey(
          selection.getStartKey()
        );

        const linkKey = blockWithLinkAtBeginning.getEntityAt(
          selection.getStartOffset()
        );

        if (linkKey) {
          const linkInstance = currentContent.getEntity(linkKey);
          const { url: currentUrl } = linkInstance.getData();

          setUrl(currentUrl);
          setOptions(getLinkOptions(linkInstance.getData()));
        }
      }
    }

    if (componentState) {
      const { contentState, entityKey } = componentState;
      const linkInstance = contentState.getEntity(entityKey);
      const { url: currentUrl } = linkInstance.getData();
      setUrl(currentUrl);
      setOptions(getLinkOptions(linkInstance.getData()));
    }

    const inputElement = document.getElementById("link-input");
    if (inputElement) {
      inputElement.focus();
    }
  }, [editorState, componentState]);

  return (
    <Modal
      className="editor-view-link-modal"
      isAlert
      showFooter={false}
      onClose={() => {
        onClose();
      }}
    >
      <div data-testid="link-modal" onClick={(e: any) => e.stopPropagation()}>
        <Input
          label={isExistingLink ? "Edit link" : "Insert URL"}
          placeholder="Insert URL"
          modifier="full-width"
          onChange={handleOnChange}
          value={url}
          id="link-input"
          autoFocus
          data-testid="link-input"
        />
        <fieldset
          className="editor-view-link-modal__options"
          data-testid="link-options"
        >
          <legend>Link options</legend>
          {LINK_OPTION_FIELDS.map(({ key, label }) => (
            <label key={key} className="editor-view-link-modal__option">
              <input
                type="checkbox"
                className="form-checkbox"
                checked={options[key]}
                onChange={toggleOption(key)}
                data-testid={`link-option-${key}`}
              />
              {label}
            </label>
          ))}
          <p className="editor-view-link-modal__hint">
            Links to other sites open in a new tab with nofollow by default.
          </p>
        </fieldset>
      </div>
      {/* Our own footer so the tab order follows the layout: Remove link, Cancel, Apply. */}
      <div className="modal__footer modal__footer--alert editor-view-link-modal__footer">
        {onRemove && canRemoveLink && (
          <button
            type="button"
            className="button button--remove-link"
            data-testid="link-modal-remove-button"
            onClick={() => onRemove(componentState)}
          >
            Remove link
          </button>
        )}
        <button
          type="button"
          className="button button--cancel"
          data-testid="link-modal-cancel-button"
          onClick={onClose}
        >
          Cancel
        </button>
        <button
          type="button"
          className="button"
          data-testid="link-modal-save-button"
          onClick={() => onSave(url, componentState, options)}
        >
          Apply
        </button>
      </div>
    </Modal>
  );
};

EditorViewLinkModal.propTypes = {
  editorState: PropTypes.object.isRequired,
  linkContentState: PropTypes.object,
  onClose: PropTypes.func.isRequired,
  onRemove: PropTypes.func,
  onSave: PropTypes.func.isRequired,
};

EditorViewLinkModal.defaultProps = {
  linkContentState: null,
  onRemove: null,
};

export default EditorViewLinkModal;
