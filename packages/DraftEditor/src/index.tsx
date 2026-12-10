// @ts-nocheck
import withUtils from "@blaze-react/utils";
import isSoftNewlineEvent from "draft-js/lib/isSoftNewlineEvent";

import {
  CompositeDecorator,
  ContentBlock,
  ContentState,
  convertFromRaw,
  convertToRaw,
  Editor,
  EditorState,
  getVisibleSelectionRect,
  Modifier,
  RichUtils,
  KeyBindingUtil,
  getDefaultKeyBinding,
} from "draft-js";
import React, {
  FunctionComponent,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import {
  ATOMIC,
  KEY_BINDING_SAVE_ACTION,
  KEY_BINDING_TOOLBAR_ACTION,
  KEY_BINDING_ADD_LINK,
  KEY_BINDING_HANDLED,
  KEY_BINDING_NOT_HANDLED,
  KEY_BINDING_UNDO,
  KEY_BINDING_REDO,
  KEY_BINDING_REMOVE_LINK,
  BLOCKQUOTE,
  HANDLED,
  HORIZONTAL_RULE,
  NOT_HANDLED,
  LINK,
  MUTABLE,
  ADD_LINK,
  UPDATE_LINK,
  BACKSPACE_COMMAND,
  UNDO,
  REDO,
  FORMAT,
  REMOVE_LINK,
} from "./constants";
import DecoratedLink from "./DecoratedLink";
import EditorViewLinkModal from "./EditorViewLinkModal";
import InlineToolbar from "./InlineToolbar";
import { IDraftEditorProps } from "./interfaces";
import { buildLinkData } from "./link-options";
import linkStrategy from "./link-strategy";
import {
  getLinkEntityAtSelection,
  removeLinkByEntity,
  removeSelectedLinks,
} from "./link-utils";
import parseTextBlock from "./text-block-parser";
import { Rect } from "./inline-toolbar-utils";

const DraftEditor: FunctionComponent<IDraftEditorProps> = ({
  utils: { buildClassNames, ErrorMessage },
  onChange,
  name,
  value,
  error,
  validationMessage,
  unSelectedText,
  handleLibraryClick,
  showTopBar,
  ...attrs
}): JSX.Element => {
  const [inlineToolbar, showInlineToolbar] = useState(false);
  const [addLinkModal, showAddLinkModal] = useState(false);
  const [linkContentState, setLinkContentState] = useState(null);

  const inputEl = useRef<any>(null);

  const handleOnEditLink = (_contentState, entityKey, children) => {
    setLinkContentState({
      contentState: _contentState,
      entityKey,
    });

    showAddLinkModal(true);
  };

  const [editorState, setEditorState] = useState(() => {
    const linkDecorator = new CompositeDecorator([
      {
        strategy: linkStrategy,
        component: DecoratedLink,
        props: {
          editLinkFn: handleOnEditLink,
        },
      },
    ]);

    if (value) {
      const newEditorState = EditorState.createWithContent(
        convertFromRaw(JSON.parse(value))
      );

      const newEditorStateWithDecorators = EditorState.set(newEditorState, {
        decorator: linkDecorator,
      });

      return newEditorStateWithDecorators;
    }

    return EditorState.createEmpty(linkDecorator);
  });

  const handleOnChange = (state) => {
    commit(state);
  };

  const focusEditor = React.useCallback(() => {
    if (inputEl.current) {
      inputEl.current.focus();
      showInlineToolbar(true);
    }
  }, []);

  useLayoutEffect(() => {
    focusEditor();
  }, [focusEditor]);

  const [selectionRect, setSelectionRect] = useState({
    left: 0,
    width: 0,
    right: 0,
    top: 0,
    bottom: 0,
    height: 0,
  });

  useLayoutEffect(() => {
    if (getVisibleSelectionRect(window) !== null) {
      setSelectionRect(getVisibleSelectionRect(window));
    }
  }, [editorState, setSelectionRect]);

  const save = (state, action) => {
    const currentContent = editorState.getCurrentContent();
    const newContent = state.getCurrentContent();

    if (
      currentContent !== newContent ||
      action === "add-link" ||
      action === "update-link"
    ) {
      setLinkContentState(null);
      showInlineToolbar(false);
    }
    if (inlineToolbar) {
      showInlineToolbar(false);
    }

    setEditorState(state);
    showInlineToolbar(true);
  };

  const onEditorChange = (newEditorState: EditorState): void => {
    const currentContent = newEditorState.getCurrentContent();
    const rawValue = convertToRaw(currentContent);

    const blocks = rawValue.blocks.map((block) => {
      if (block.type === "atomic" && !!block.text.trim()) {
        block.text = block.text.replace(/\s+/g, " ");
      }
      return block;
    });

    rawValue.blocks = blocks;

    const rawValueString = JSON.stringify({
      ...rawValue,
    });

    const eventFormat = {
      event: {
        target: {
          name,
          value: rawValueString,
        },
      },
    };
    if (onChange) {
      setEditorState(newEditorState);
      onChange(eventFormat);
    }
  };

  // Draft only calls onChange for its own edits, so report ours to the form too.
  const commit = (state, action) => {
    save(state, action);
    onEditorChange(state);
  };

  const contentState: ContentState = editorState.getCurrentContent();

  const getBlockStyle = (block: ContentBlock): string => {
    const isBlockquote: boolean = block.getType() === BLOCKQUOTE;
    return buildClassNames({
      "custom-DraftEditor-blockquote": isBlockquote,
    });
  };

  const handleKeyCommand = (command) => {
    if (command === KEY_BINDING_UNDO) {
      const undoState = EditorState.undo(editorState);
      commit(undoState, UNDO);
      return KEY_BINDING_HANDLED;
    }

    // REDO is Draft's own Ctrl+Y binding on Windows/Linux.
    if (command === KEY_BINDING_REDO || command === REDO) {
      commit(EditorState.redo(editorState), REDO);
      return KEY_BINDING_HANDLED;
    }

    if (command === KEY_BINDING_REMOVE_LINK) {
      const unlinked = removeSelectedLinks(editorState);
      if (unlinked === editorState) {
        return KEY_BINDING_NOT_HANDLED;
      }
      commit(unlinked, REMOVE_LINK);
      return KEY_BINDING_HANDLED;
    }

    if (command === KEY_BINDING_ADD_LINK) {
      showAddLinkModal(true);
      return KEY_BINDING_HANDLED;
    }

    if (command === KEY_BINDING_SAVE_ACTION) {
      save(editorState);
      return KEY_BINDING_HANDLED;
    }

    if (command === KEY_BINDING_TOOLBAR_ACTION) {
      showInlineToolbar(true);

      const currentContent = editorState.getCurrentContent();

      const selection = editorState.getSelection().merge({
        anchorKey: currentContent.getFirstBlock().getKey(),
        anchorOffset: 0,
        focusOffset: currentContent.getLastBlock().getText().length,
        focusKey: currentContent.getLastBlock().getKey(),
      });

      setEditorState(EditorState.forceSelection(editorState, selection));
    }

    const newState = RichUtils.handleKeyCommand(editorState, command);

    if (newState && command !== BACKSPACE_COMMAND) {
      commit(newState, FORMAT);

      return KEY_BINDING_HANDLED;
    }

    return KEY_BINDING_NOT_HANDLED;
  };

  const handleAddLink = (url, linkState, options) => {
    if (url === "") {
      if (linkState) {
        commit(removeLinkByEntity(editorState, linkState.entityKey), REMOVE_LINK);
      } else {
        const selection = editorState.getSelection();
        if (!selection.isCollapsed()) {
          const newEditorState = RichUtils.toggleLink(
            editorState,
            selection,
            null
          );
          commit(newEditorState, ADD_LINK);
        }
      }
    } else {
      const contentState = editorState.getCurrentContent();

      if (linkState) {
        const { entityKey } = linkState;
        const contentStateWithLink = contentState.replaceEntityData(
          entityKey,
          buildLinkData(contentState.getEntity(entityKey).getData(), url, options)
        );
        const newEditorState = EditorState.set(editorState, {
          currentContent: contentStateWithLink,
        });

        commit(newEditorState, UPDATE_LINK);
      } else {
        // Text selected inside a link re-links it: keep that link's other data
        // (imported href, title, rel values the modal does not manage).
        const linkKeyAtSelection = getLinkEntityAtSelection(editorState);
        const existingLinkData = linkKeyAtSelection
          ? contentState.getEntity(linkKeyAtSelection).getData()
          : {};
        const contentStateWithEntity = contentState.createEntity(
          LINK,
          MUTABLE,
          buildLinkData(existingLinkData, url, options)
        );

        const entityKey = contentStateWithEntity.getLastCreatedEntityKey();
        const selection = editorState.getSelection();

        // With no text selected, insert the URL itself as the link text.
        const newEditorState = selection.isCollapsed()
          ? EditorState.push(
              editorState,
              Modifier.insertText(
                contentStateWithEntity,
                selection,
                url,
                editorState.getCurrentInlineStyle(),
                entityKey
              ),
              "insert-characters"
            )
          : EditorState.set(editorState, {
              currentContent: Modifier.applyEntity(
                contentStateWithEntity,
                selection,
                entityKey
              ),
            });

        commit(newEditorState, ADD_LINK);
      }
    }

    showAddLinkModal(false);
  };

  const handleRemoveLink = (linkState) => {
    commit(
      linkState
        ? removeLinkByEntity(editorState, linkState.entityKey)
        : removeSelectedLinks(editorState),
      REMOVE_LINK
    );
    showAddLinkModal(false);
  };

  const handleReturn = (event: any) => {
    if (isSoftNewlineEvent(event)) {
      onEditorChange(RichUtils.insertSoftNewline(editorState));
      return HANDLED;
    }
    return NOT_HANDLED;
  };

  const myKeyBindingFn = (e) => {
    if (e.keyCode === 90 && KeyBindingUtil.hasCommandModifier(e)) {
      return e.shiftKey ? KEY_BINDING_REDO : KEY_BINDING_UNDO;
    }

    if (e.keyCode === 83 && KeyBindingUtil.hasCommandModifier(e)) {
      return KEY_BINDING_SAVE_ACTION;
    }

    if (e.keyCode === 65 && KeyBindingUtil.hasCommandModifier(e)) {
      return KEY_BINDING_TOOLBAR_ACTION;
    }

    if (e.keyCode === 75 && KeyBindingUtil.hasCommandModifier(e)) {
      return e.shiftKey ? KEY_BINDING_REMOVE_LINK : KEY_BINDING_ADD_LINK;
    }

    return getDefaultKeyBinding(e);
  };

  const blockRenderer = (contentBlock: any) => {
    const type = contentBlock.getType();

    if (type !== ATOMIC) {
      return null;
    }

    const entityKey = contentBlock.getEntityAt(0);

    if (!entityKey) {
      return {
        editable: false,
      };
    }

    const entity = contentState.getEntity(entityKey);

    if (entity && entity.type === HORIZONTAL_RULE) {
      return {
        component: () => <hr />,
        editable: false,
      };
    }

    return "";
  };

  const getSelectedText = () => {
    const selectionState = editorState.getSelection();
    const anchorKey = selectionState.getAnchorKey();
    const currentContent = editorState.getCurrentContent();
    const currentContentBlock = currentContent.getBlockForKey(anchorKey);
    const start = selectionState.getStartOffset();
    const end = selectionState.getEndOffset();
    return currentContentBlock.getText().slice(start, end);
  };

  return (
    <>
      <div
        className="custom-DraftEditor-root editor-view__textblock"
        onClick={(e: any) => {
          e.stopPropagation();
          focusEditor;
        }}
      >
        <div
          className="editor-view__textblock--editor"
          ref={(el) => {
            if (!el) return;
            Rect.rect = el.getBoundingClientRect();
          }}
        >
          <InlineToolbar
            editorState={editorState}
            setEditorState={setEditorState}
            selectionRect={selectionRect}
            showAddLinkModal={showAddLinkModal}
            onChange={(state) => handleOnChange(state)}
            visible={inlineToolbar && getSelectedText() !== ""}
          />
          <Editor
            ref={inputEl}
            handleKeyCommand={handleKeyCommand}
            blockStyleFn={getBlockStyle}
            editorState={editorState}
            onChange={onEditorChange}
            blockRendererFn={blockRenderer}
            handleReturn={handleReturn}
            keyBindingFn={myKeyBindingFn}
            {...attrs}
          />
        </div>
      </div>
      {addLinkModal && (
        <EditorViewLinkModal
          editorState={editorState}
          onClose={() => {
            showAddLinkModal(false);
            setLinkContentState(undefined);
          }}
          onSave={(url, linkState, options) => {
            handleAddLink(url, linkState, options);
            setLinkContentState(undefined);
          }}
          onRemove={(linkState) => {
            handleRemoveLink(linkState);
            setLinkContentState(undefined);
          }}
          linkContentState={linkContentState}
        />
      )}
      {error && <ErrorMessage message={validationMessage} />}
    </>
  );
};

DraftEditor.defaultProps = {
  error: false,
  name: "editor",
  unSelectedText: "Make sure you have a text selected",
  validationMessage: "This field is required",
};

export default withUtils(DraftEditor);
export { parseTextBlock };
