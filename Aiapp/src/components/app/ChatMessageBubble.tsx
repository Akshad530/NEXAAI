import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { ChatMessage } from '@/state/ChatProvider';

type Props = {
  message: ChatMessage;
  onFollowUpPress?: (question: string) => void;
};

function renderInline(text: string, isUser: boolean) {
  const parts = text.split(/(\*\*[^*]+\*\*|\$[^$\n]+\$)/g).filter(Boolean);

  return parts.map((part, index) => {
    const isBold = part.startsWith('**') && part.endsWith('**');
    const isMath = part.startsWith('$') && part.endsWith('$');
    const content = isBold || isMath ? part.slice(isBold ? 2 : 1, isBold ? -2 : -1) : part;

    return (
      <Text
        key={`${index}-${content}`}
        style={[
          isUser ? styles.userInlineText : styles.assistantInlineText,
          isBold && (isUser ? styles.userBoldText : styles.assistantBoldText),
          isMath && (isUser ? styles.userMathText : styles.assistantMathText),
        ]}
      >
        {content}
      </Text>
    );
  });
}

function getDisplayMath(lines: string[], startIndex: number) {
  const firstLine = lines[startIndex].trim();
  if (firstLine.endsWith('$$') && firstLine.length > 4) {
    return { equation: firstLine.slice(2, -2).trim(), endIndex: startIndex };
  }

  const equationLines = [firstLine.slice(2)];
  let endIndex = startIndex;

  for (let index = startIndex + 1; index < lines.length; index += 1) {
    const line = lines[index];
    endIndex = index;
    if (line.trim().endsWith('$$')) {
      equationLines.push(line.replace(/\$\$\s*$/, ''));
      break;
    }
    equationLines.push(line);
  }

  return { equation: equationLines.join('\n').trim(), endIndex };
}

export default function ChatMessageBubble({ message, onFollowUpPress }: Props) {
  const isUser = message.role === 'user';
  const lines = message.content.split('\n');
  const content: React.ReactNode[] = [];

  for (let lineIndex = 0; lineIndex < lines.length; lineIndex += 1) {
    const line = lines[lineIndex];
    const trimmed = line.trim();

    if (!trimmed) {
      content.push(<View key={`space-${lineIndex}`} style={styles.paragraphSpace} />);
      continue;
    }

    if (trimmed.startsWith('$$')) {
      const math = getDisplayMath(lines, lineIndex);
      content.push(
        <View key={`math-${lineIndex}`} style={[styles.mathBlock, isUser && styles.userMathBlock]}>
          <Text selectable style={[styles.mathBlockText, isUser && styles.userMathBlockText]}>
            {math.equation}
          </Text>
        </View>
      );
      lineIndex = math.endIndex;
      continue;
    }

    const headingMatch = trimmed.match(/^(#{1,3})\s+(.+)$/);
    if (headingMatch) {
      content.push(
        <View key={`heading-${lineIndex}`} style={[styles.headingBlock, isUser && styles.userHeadingBlock]}>
          <Text style={[styles.headingText, isUser && styles.userHeadingText]}>
            {renderInline(headingMatch[2], isUser)}
          </Text>
        </View>
      );
      continue;
    }

    const isBullet = /^[-*]\s+/.test(trimmed);
    const numberMatch = trimmed.match(/^(\d+)\.\s+(.+)$/);
    const body = isBullet ? trimmed.replace(/^[-*]\s+/, '') : numberMatch ? numberMatch[2] : line;

    content.push(
      <View key={`line-${lineIndex}`} style={[styles.lineContainer, (isBullet || numberMatch) && styles.listItem]}>
        {isBullet && <Text style={isUser ? styles.userBullet : styles.assistantBullet}>•</Text>}
        {numberMatch && (
          <Text style={isUser ? styles.userBullet : styles.assistantBullet}>{numberMatch[1]}.</Text>
        )}
        <Text style={isUser ? styles.userText : styles.assistantText}>{renderInline(body, isUser)}</Text>
      </View>
    );
  }

  return (
    <View style={[styles.row, isUser ? styles.userRow : styles.assistantRow]}>
      <View style={[styles.bubble, isUser ? styles.userBubble : styles.assistantBubble]}>{content}</View>

      {!isUser && message.followUps && message.followUps.length > 0 && (
        <View style={styles.followUpsContainer}>
          <Text style={styles.followUpsLabel}>Continue exploring</Text>
          {message.followUps.map(question => (
            <TouchableOpacity
              key={question}
              style={styles.followUpButton}
              onPress={() => onFollowUpPress?.(question)}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel={`Ask: ${question}`}
              disabled={!onFollowUpPress}
            >
              <Text style={styles.followUpText}>{question}</Text>
              <Feather name="arrow-up-right" size={16} color="#666666" />
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    marginVertical: 10,
    width: '100%',
  },
  userRow: {
    alignItems: 'flex-end',
    paddingRight: 8,
  },
  assistantRow: {
    alignItems: 'flex-start',
    paddingLeft: 8,
  },
  bubble: {
    maxWidth: '85%',
    borderRadius: 18,
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  userBubble: {
    backgroundColor: '#1D1D1D',
    borderBottomRightRadius: 4,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 2,
  },
  assistantBubble: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8E8E8',
    borderBottomLeftRadius: 4,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  lineContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  listItem: {
    marginVertical: 3,
  },
  paragraphSpace: {
    height: 9,
  },
  userText: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 15,
    lineHeight: 23,
    fontWeight: '400',
  },
  assistantText: {
    flex: 1,
    color: '#242424',
    fontSize: 15,
    lineHeight: 23,
    fontWeight: '400',
  },
  userInlineText: {
    color: '#FFFFFF',
    fontSize: 15,
    lineHeight: 23,
  },
  assistantInlineText: {
    color: '#242424',
    fontSize: 15,
    lineHeight: 23,
  },
  userBoldText: {
    fontWeight: '700',
  },
  assistantBoldText: {
    color: '#111111',
    backgroundColor: '#F0F0F0',
    fontWeight: '700',
  },
  userMathText: {
    fontFamily: 'monospace',
    fontWeight: '600',
  },
  assistantMathText: {
    color: '#202020',
    backgroundColor: '#F3F3F3',
    fontFamily: 'monospace',
    fontWeight: '600',
  },
  headingBlock: {
    alignSelf: 'stretch',
    backgroundColor: '#F3F3F3',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
    marginBottom: 8,
  },
  userHeadingBlock: {
    backgroundColor: '#333333',
  },
  headingText: {
    color: '#171717',
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '700',
  },
  userHeadingText: {
    color: '#FFFFFF',
  },
  mathBlock: {
    alignSelf: 'stretch',
    backgroundColor: '#F5F5F5',
    borderWidth: 1,
    borderColor: '#E5E5E5',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    marginVertical: 7,
  },
  userMathBlock: {
    backgroundColor: '#303030',
    borderColor: '#464646',
  },
  mathBlockText: {
    color: '#171717',
    fontFamily: 'monospace',
    fontSize: 15,
    lineHeight: 23,
    textAlign: 'center',
    fontWeight: '600',
  },
  userMathBlockText: {
    color: '#FFFFFF',
  },
  userBullet: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
    marginRight: 8,
    marginTop: 2,
  },
  assistantBullet: {
    color: '#1D1D1D',
    fontSize: 15,
    fontWeight: '600',
    marginRight: 8,
    marginTop: 2,
  },
  followUpsContainer: {
    width: '85%',
    gap: 7,
    marginTop: 10,
  },
  followUpsLabel: {
    color: '#777777',
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.2,
    paddingHorizontal: 2,
  },
  followUpButton: {
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#DEDEDE',
    borderRadius: 12,
    paddingHorizontal: 13,
    paddingVertical: 10,
  },
  followUpText: {
    flex: 1,
    color: '#282828',
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500',
  },
});
